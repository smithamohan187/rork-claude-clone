"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Building2, ChevronRight, MessageCircle, Star } from "lucide-react";
import { Avatar } from "@/components/detail/Avatar";
import type { SubscribedBusiness } from "@/lib/api/services/subscription.service";

// "05 Jan 2026" (same format as the app's "Joined" text).
function joined(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// One subscribed business: cover picture, name, category and join date, rating, description,
// points and active offers, and the Message / Unsubscribe buttons. The picture and the name open the business page.
export function SubscribedCard({ item, onUnsubscribe }: { item: SubscribedBusiness; onUnsubscribe: (b: SubscribedBusiness) => void }) {
  // If the cover address is broken, show the green block instead of a broken picture.
  const [coverFailed, setCoverFailed] = useState(false);
  const meta = [item.category_name, joined(item.subscribed_at) ? `Joined ${joined(item.subscribed_at)}` : ""].filter(Boolean).join(" • ");
  return (
    <li className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline transition hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]">
      <Link
        href={`/business-profile/${item.id}`}
        aria-label={`Open ${item.name}`}
        className="relative block aspect-[16/7] w-full cursor-pointer bg-light-green outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/50"
      >
        {item.cover_url && !coverFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture; the backend host is not set up for next/image
          <img src={item.cover_url} alt="" loading="lazy" onError={() => setCoverFailed(true)} className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-brand-dark" aria-hidden>
            <Building2 size={40} />
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <Avatar name={item.name} url={item.logo_url} size={40} />
            <div className="min-w-0 flex-1">
              <Link
                href={`/business-profile/${item.id}`}
                className="group flex min-h-6 cursor-pointer items-center gap-1 rounded outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <span className="truncate text-[17px] font-bold text-foreground group-hover:text-brand-dark">{item.name}</span>
                <ChevronRight size={16} className="shrink-0 text-placeholder" aria-hidden />
              </Link>
              {meta ? <p className="text-[12px] text-muted-foreground">{meta}</p> : null}
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-light-green px-2.5 py-1 text-[12px] font-bold text-brand-dark" title="Average rating">
            <Star size={12} className="fill-gold text-gold" aria-hidden />
            {item.avg_rating.toFixed(1)}
          </span>
        </div>

        {item.description ? <p className="line-clamp-2 text-[13px] leading-[18px] break-words text-[#374151]">{item.description}</p> : null}

        <dl className="mt-auto grid grid-cols-2 divide-x divide-hairline rounded-xl bg-light-green py-3 text-center">
          <div>
            <dd className="text-[15px] font-bold text-foreground">{item.points.toLocaleString()}</dd>
            <dt className="text-[11px] text-muted-foreground">Points</dt>
          </div>
          <div>
            <dd className="text-[15px] font-bold text-foreground">{item.active_offer_count}</dd>
            <dt className="text-[11px] text-muted-foreground">Active Offers</dt>
          </div>
        </dl>

        <div className="flex gap-2.5">
          {/* Messages need the chat screens, which are not on the website yet. */}
          <button
            type="button"
            disabled
            title="Messages are coming soon"
            className="flex min-h-11 flex-1 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-[14px] font-bold text-white opacity-50"
          >
            <MessageCircle size={16} aria-hidden />
            Message
            <span className="rounded-full bg-white/25 px-1.5 text-[10px] font-semibold">Soon</span>
          </button>
          <button
            type="button"
            onClick={() => onUnsubscribe(item)}
            aria-label={`Unsubscribe from ${item.name}`}
            className="min-h-11 flex-1 cursor-pointer rounded-xl border-[1.5px] border-[#fecaca] bg-white px-3 text-[14px] font-bold text-destructive outline-none transition hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30"
          >
            Unsubscribe
          </button>
        </div>
      </div>
    </li>
  );
}

// The "Unsubscribe?" question (same words as the app's sheet). `target` is the business being asked about, or null when closed.
export function UnsubscribeDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: SubscribedBusiness | null;
  onClose: () => void;
  onConfirm: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = target !== null;
  // The text stays while the dialog closes, so keep the last business around.
  const [last, setLast] = useState<SubscribedBusiness | null>(null);
  if (target && target !== last) setLast(target);
  const shown = target ?? last;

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
      aria-label="Unsubscribe?"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white p-6 text-center shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/45"
    >
      <span className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-light-green text-brand-dark" aria-hidden>
        <Bell size={26} />
      </span>
      <h2 className="text-[18px] font-bold text-foreground">Unsubscribe?</h2>
      <p className="mt-2 text-[14px] leading-5 text-[#374151]">
        You&apos;ll stop receiving offers and updates from {shown?.name ?? "this business"}. Your {shown?.points.toLocaleString() ?? 0} points will stay in your account, and you can resubscribe anytime.
      </p>
      <div className="mt-5 flex gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 flex-1 cursor-pointer rounded-xl bg-input-fill text-[15px] font-bold text-[#374151] outline-none transition hover:bg-hairline focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          Keep
        </button>
        <button
          type="button"
          onClick={() => shown && onConfirm(shown.id)}
          className="min-h-12 flex-1 cursor-pointer rounded-xl bg-destructive text-[15px] font-bold text-white outline-none transition hover:bg-destructive/90 focus-visible:ring-4 focus-visible:ring-destructive/40"
        >
          Yes, Unsubscribe
        </button>
      </div>
    </dialog>
  );
}
