import type { ReactNode } from "react";
import { Loader2, Lock, TriangleAlert } from "lucide-react";
import { Star } from "lucide-react";

// Row of five stars, filled up to the rating (the app's StarRatingDisplay).
export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= Math.round(rating) ? "text-gold" : "text-field-rule"}
          fill={n <= Math.round(rating) ? "currentColor" : "none"}
        />
      ))}
    </span>
  );
}

// White rounded panel with a heading, used in the side column and under the tabs.
export function Panel({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
      <h2 className="mb-3 flex items-center gap-2 text-[17px] font-bold text-foreground">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

// Spinner line for a section that is loading.
export function SectionLoading({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-10 text-[14px] text-muted-foreground">
      <Loader2 className="animate-spin text-brand-dark" size={18} aria-hidden />
      {label}
    </div>
  );
}

// Plain-words error with a "Try again" button.
export function SectionError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-error-tint p-5 text-center text-[14px] text-destructive">
      <span className="flex items-center gap-2 font-semibold">
        <TriangleAlert size={16} aria-hidden />
        {message}
      </span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 cursor-pointer rounded-full bg-brand-dark px-5 font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

// Friendly empty box ("No offers yet").
export function EmptyBox({ title, hint, icon }: { title: string; hint?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[20px] bg-input-fill px-6 py-12 text-center">
      {icon}
      <p className="text-[16px] font-semibold text-foreground">{title}</p>
      {hint ? <p className="max-w-sm text-[14px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

// Shown in place of offers / events / posts for people who have not subscribed yet.
export function LockedBox({ what, onSubscribe, busy }: { what: string; onSubscribe: () => void; busy: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[20px] bg-light-green px-6 py-12 text-center">
      <Lock size={36} strokeWidth={1.5} className="text-brand-dark" aria-hidden />
      <p className="text-[18px] font-bold text-foreground">{what} locked</p>
      <p className="text-[14px] text-muted-foreground">Subscribe to this business to see its {what.toLowerCase()}.</p>
      <button
        type="button"
        onClick={onSubscribe}
        disabled={busy}
        className="mt-1 min-h-11 cursor-pointer rounded-full bg-brand-dark px-6 font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        Subscribe
      </button>
    </div>
  );
}

// Round filter chip used above the offers and events lists.
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string; count: number }[];
  value: T;
  onChange: (key: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={`min-h-11 cursor-pointer rounded-full border px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
            value === o.key
              ? "border-brand-dark bg-brand-dark text-white"
              : "border-brand-dark/40 bg-white text-brand-dark hover:bg-light-green"
          }`}
        >
          {o.label} ({o.count})
        </button>
      ))}
    </div>
  );
}
