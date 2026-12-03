"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useLikers } from "@/hooks/useLikers";
import type { LikeContentType } from "@/lib/api/services/likes.service";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import { Avatar } from "./Avatar";

// Pop-up list of the people who liked something (the app's "Likes" sheet). Loads only while open.
export function LikersDialog({
  open,
  onClose,
  contentType,
  contentId,
  count,
}: {
  open: boolean;
  onClose: () => void;
  contentType: LikeContentType;
  contentId: string;
  count: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = useLikers(contentType, contentId, open);

  // Open or close the native dialog when `open` changes.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // A click on the dark area around the box closes it.
        if (e.target === ref.current) onClose();
      }}
      aria-label="People who liked this"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white p-0 shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
        <h2 className="text-[17px] font-bold text-foreground">
          {count} {count === 1 ? "Like" : "Likes"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-11 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto px-5 py-3">
        {list.isLoading ? (
          <SectionLoading label="Loading..." />
        ) : list.errorMessage ? (
          <SectionError message={list.errorMessage} onRetry={list.retry} />
        ) : list.likers.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted-foreground">No likes yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-hairline">
            {list.likers.map((p) => (
              <li key={p.profile_id} className="flex items-center gap-3 py-3">
                <Avatar name={p.display_name} url={p.avatar_url} size={36} />
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">{p.display_name}</span>
              </li>
            ))}
          </ul>
        )}
        {list.hasMore ? (
          <button
            type="button"
            onClick={list.loadMore}
            disabled={list.isLoadingMore}
            className="mt-2 min-h-11 w-full cursor-pointer rounded-full text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:opacity-60"
          >
            {list.isLoadingMore ? "Loading..." : "Show more"}
          </button>
        ) : null}
      </div>
    </dialog>
  );
}
