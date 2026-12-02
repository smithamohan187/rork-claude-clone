"use client";

import { useState, type KeyboardEvent } from "react";
import { Controller, useWatch } from "react-hook-form";
import { Info, Loader2, Star } from "lucide-react";
import { REVIEW_MAX_LENGTH, useBusinessRating } from "@/hooks/useBusinessRating";
import { SectionError } from "./parts";

// Five big stars to click (or move through with the arrow keys). Value 0 means nothing chosen yet.
function StarPicker({ value, onChange, disabled }: { value: number; onChange: (n: number) => void; disabled?: boolean }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  // Left/right and up/down arrows change the number of stars, like a native radio group.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, (value || 0) + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, (value || 2) - 1));
    }
  };

  return (
    <div role="radiogroup" aria-label="Your rating" onKeyDown={onKeyDown} onMouseLeave={() => setHover(0)} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} ${n === 1 ? "star" : "stars"}`}
          tabIndex={value === n || (value === 0 && n === 1) ? 0 : -1}
          disabled={disabled}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Star size={30} className={n <= shown ? "text-gold" : "text-field-rule"} fill={n <= shown ? "currentColor" : "none"} aria-hidden />
        </button>
      ))}
    </div>
  );
}

// "Rate this business" form shown at the top of the Ratings & reviews panel (the web version of the
// app's rating sheet). Same rules as the app: only subscribers can rate, owners cannot rate their own
// business, and one rating per person that can be updated or removed.
export function RatingForm({
  businessId,
  businessName,
  isOwner,
  isSubscribed,
  subscriptionLoading,
  onSubscribe,
  subscribing,
}: {
  businessId: string;
  businessName: string;
  isOwner: boolean;
  isSubscribed: boolean;
  subscriptionLoading: boolean;
  onSubscribe: () => void;
  subscribing: boolean;
}) {
  const canRate = isSubscribed && !isOwner;
  const r = useBusinessRating(businessId, !isOwner);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [editing, setEditing] = useState(false);
  const { control, register, formState } = r.form;
  const text = useWatch({ control, name: "review_text" }) ?? "";

  // Owners cannot rate their own business (the app hides the button for them).
  if (isOwner) {
    return (
      <p className="mb-5 rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">You can&apos;t rate your own business.</p>
    );
  }

  if (subscriptionLoading || r.loading) {
    return <div className="mb-5 h-24 animate-pulse rounded-xl bg-input-fill" role="status" aria-label="Loading your rating" />;
  }

  if (r.loadError) {
    return (
      <div className="mb-5">
        <SectionError message={r.loadError} onRetry={r.retry} />
      </div>
    );
  }

  // Not subscribed: explain why rating is locked and offer the Subscribe button (like the app's sheet).
  if (!canRate) {
    return (
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-[#FEF3C7] px-4 py-3 text-[#854F0B]">
        <Info size={18} aria-hidden className="shrink-0" />
        <p className="min-w-0 flex-1 text-[14px] font-semibold break-words">Subscribe to {businessName} to leave a rating</p>
        <button
          type="button"
          onClick={onSubscribe}
          disabled={subscribing}
          className="min-h-11 cursor-pointer rounded-full bg-[#854F0B] px-5 text-[14px] font-bold text-white outline-none transition hover:bg-[#6d4009] focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {subscribing ? "Subscribing..." : "Subscribe"}
        </button>
      </div>
    );
  }

  const hasRated = Boolean(r.mine);
  const showForm = !hasRated || editing;

  return (
    <div className="mb-6 rounded-xl border border-hairline bg-[#FAFAFA] p-4">
      {r.notice ? (
        <p role="status" className="mb-3 rounded-xl bg-light-green px-3 py-2 text-[14px] font-semibold text-brand-dark">
          {r.notice}
        </p>
      ) : null}

      {!showForm && r.mine ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-foreground">
            <Star size={18} className="text-gold" fill="currentColor" aria-hidden />
            You rated {r.mine.rating} {r.mine.rating === 1 ? "star" : "stars"}
          </p>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-11 cursor-pointer rounded-full border border-brand-dark/40 bg-white px-5 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            Edit
          </button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={r.submit(() => setEditing(false))}
          className="flex flex-col gap-4"
        >
          <div>
            <h3 className="text-[16px] font-bold text-foreground">{hasRated ? "Update your rating" : "Rate this business"}</h3>
            <p className="text-[13px] break-words text-muted-foreground">{businessName}</p>
          </div>

          <div>
            <p className="mb-1 text-[12px] font-bold tracking-wide text-brand-dark uppercase">Your rating</p>
            <Controller control={control} name="rating" render={({ field }) => <StarPicker value={field.value} onChange={field.onChange} disabled={r.saving} />} />
            {formState.errors.rating ? (
              <p role="alert" className="mt-1 text-[13px] text-destructive">{formState.errors.rating.message}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="review-text" className="mb-1 block text-[12px] font-bold tracking-wide text-brand-dark uppercase">
              Write a review (optional)
            </label>
            <textarea
              id="review-text"
              rows={3}
              maxLength={REVIEW_MAX_LENGTH}
              placeholder="What did you love? Any tips for other subscribers?"
              disabled={r.saving}
              className="w-full resize-y rounded-xl border border-transparent bg-input-fill p-3 text-[15px] text-foreground outline-none placeholder:text-placeholder focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/30 disabled:opacity-60"
              {...register("review_text")}
            />
            <div className="mt-1 flex items-start justify-between gap-3">
              <p role="alert" className="text-[13px] text-destructive">{formState.errors.review_text?.message}</p>
              <p className="shrink-0 text-[12px] text-muted-foreground">{text.length}/{REVIEW_MAX_LENGTH}</p>
            </div>
          </div>

          {r.errorMessage ? (
            <p role="alert" className="rounded-xl bg-error-tint p-3 text-[13px] text-destructive">{r.errorMessage}</p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={r.saving || r.removing}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {r.saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              {r.saving ? "Saving..." : hasRated ? "Update Rating" : "Submit Rating"}
            </button>
            {hasRated ? (
              <button
                type="button"
                onClick={() => {
                  r.form.reset({ rating: r.mine?.rating ?? 0, review_text: r.mine?.review_text ?? "" });
                  setEditing(false);
                }}
                disabled={r.saving}
                className="min-h-11 cursor-pointer rounded-full px-4 text-[14px] font-semibold text-muted-foreground outline-none transition hover:text-brand-dark focus-visible:ring-4 focus-visible:ring-primary/40 disabled:opacity-60"
              >
                Cancel
              </button>
            ) : null}
            {hasRated ? (
              confirmingRemove ? (
                <span className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground sm:ml-auto">
                  Remove your rating?
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingRemove(false);
                      setEditing(false);
                      r.remove();
                    }}
                    disabled={r.removing}
                    className="min-h-11 cursor-pointer rounded-full px-3 font-bold text-destructive outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingRemove(false)}
                    className="min-h-11 cursor-pointer rounded-full px-3 font-semibold outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40"
                  >
                    Keep it
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(true)}
                  disabled={r.saving || r.removing}
                  className="min-h-11 cursor-pointer rounded-full px-4 text-[14px] font-semibold text-destructive outline-none transition hover:underline focus-visible:ring-4 focus-visible:ring-primary/40 disabled:opacity-60 sm:ml-auto"
                >
                  Remove my rating
                </button>
              )
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
