"use client";

import { Check, Sparkles, X } from "lucide-react";

// Round close button used on both banners.
function CloseButton({ onClick, label, light }: { onClick: () => void; label: string; light?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
        light ? "text-white/80 hover:bg-white/15 hover:text-white" : "text-brand-dark hover:bg-brand-dark/10"
      }`}
    >
      <X size={18} aria-hidden />
    </button>
  );
}

// Green banner shown when the page is opened from a QR code or link (?subscribe=1) and the visitor
// is not subscribed yet: "Subscribe to X - Earn N welcome points". The visitor can close it.
export function SubscribeBanner({
  name,
  points,
  busy,
  onSubscribe,
  onDismiss,
}: {
  name: string;
  points: number;
  busy: boolean;
  onSubscribe: () => void;
  onDismiss: () => void;
}) {
  return (
    <section
      aria-label="Subscribe invitation"
      className="mb-4 flex items-center gap-2 rounded-[20px] bg-brand-dark py-2 pr-2 pl-4 text-white shadow-[0_6px_18px_rgba(0,0,0,0.16)] sm:gap-4"
    >
      <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-white/20 sm:flex" aria-hidden>
        <Sparkles size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold break-words">Subscribe to {name}</p>
        <p className="text-[13px] text-white/80">Earn {points} welcome points</p>
      </div>
      <button
        type="button"
        onClick={onSubscribe}
        disabled={busy}
        className="min-h-11 shrink-0 cursor-pointer rounded-full bg-white px-5 text-[14px] font-bold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Subscribing..." : "Subscribe"}
      </button>
      <CloseButton onClick={onDismiss} label="Dismiss this message" light />
    </section>
  );
}

// Light-green confirmation, e.g. "You're now a member of X! You've been credited 50 welcome points."
export function SuccessBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div role="status" className="mb-4 flex items-center gap-3 rounded-[20px] bg-light-green py-2 pr-2 pl-4 text-brand-dark ring-1 ring-primary/30">
      <Check size={18} className="shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-[15px] font-semibold break-words">{message}</p>
      <CloseButton onClick={onDismiss} label="Dismiss this message" />
    </div>
  );
}
