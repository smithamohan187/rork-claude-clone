"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle } from "lucide-react";

// The frame shared by all the Privacy & Security pages: a back arrow, the page title, and a readable
// column about 700px wide. "wide" is for pages that need a little more room.
export function SettingsPage({
  title,
  backHref,
  backLabel,
  children,
}: {
  title: string;
  backHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          aria-label={backLabel}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={22} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{title}</h1>
      </div>
      {children}
    </main>
  );
}

// The white rounded box the settings content sits in.
export const SETTINGS_CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-8";

// The small grey capital heading above a group (same as the app's section titles).
export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 text-[12px] font-bold tracking-[1px] text-muted-foreground uppercase">{children}</h2>;
}

// Grey pulsing shapes while a settings page loads.
export function SettingsSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="flex animate-pulse flex-col gap-3 rounded-[20px] bg-white p-5 ring-1 ring-hairline md:p-8">
      {Array.from({ length: rows }, (_, n) => (
        <div key={n} className="h-14 rounded-[12px] bg-input-fill" />
      ))}
    </div>
  );
}

// A question in a pop-up (the website's version of the app's Alert.alert with Cancel and a red action).
// Uses the browser's own <dialog>, like the Unsubscribe question. `error` stays inside the box so the
// visitor sees why the action failed.
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  busyLabel,
  cancelLabel = "Cancel",
  busy,
  error,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busyLabel: string;
  cancelLabel?: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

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
      onCancel={(e) => {
        // Escape must not close the box while the request is running.
        if (busy) e.preventDefault();
      }}
      onClick={(e) => {
        // A click on the dark area around the box closes it.
        if (e.target === ref.current && !busy) onClose();
      }}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white p-6 text-center shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/45"
    >
      <h2 className="text-[18px] font-bold text-foreground">{title}</h2>
      <div className="mt-2 text-[14px] leading-5 break-words text-[#374151]">{children}</div>
      {error ? (
        <p role="alert" className="mt-3 rounded-[12px] bg-error-tint px-3.5 py-3 text-[13px] font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="min-h-12 flex-1 cursor-pointer rounded-xl bg-input-fill text-[15px] font-bold text-[#374151] outline-none transition hover:bg-hairline focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-60"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-destructive text-[15px] font-bold text-white outline-none transition hover:bg-destructive/90 focus-visible:ring-4 focus-visible:ring-destructive/40 disabled:cursor-default disabled:opacity-60"
        >
          {busy ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
              {busyLabel}
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </dialog>
  );
}
