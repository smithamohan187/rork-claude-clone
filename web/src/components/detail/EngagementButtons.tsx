"use client";

import { Bookmark, Heart, Loader2, MessageCircle, Share2 } from "lucide-react";

const BUTTON =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

// Like button with the number of likes. The number opens the list of people who liked (when `onShowLikers` is given).
// Owners cannot like their own content, so for them it is a plain, disabled count.
export function LikeButton({
  liked,
  count,
  disabled,
  onToggle,
  onShowLikers,
}: {
  liked: boolean;
  count: number;
  disabled?: boolean;
  onToggle: () => void;
  onShowLikers?: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={liked}
        aria-label={liked ? "Unlike" : "Like"}
        title={disabled ? "You cannot like your own content" : undefined}
        className={`${BUTTON} ${liked ? "border-destructive/40 bg-error-tint text-destructive" : "border-hairline bg-white text-muted-foreground hover:bg-input-fill"}`}
      >
        <Heart size={18} fill={liked ? "currentColor" : "none"} aria-hidden />
        {liked ? "Liked" : "Like"}
      </button>
      {onShowLikers ? (
        <button
          type="button"
          onClick={onShowLikers}
          disabled={count === 0}
          aria-label={`${count} ${count === 1 ? "like" : "likes"}, see who liked`}
          className="min-h-11 min-w-11 cursor-pointer rounded-full px-2 text-[14px] font-semibold text-muted-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:no-underline"
        >
          {count}
        </button>
      ) : (
        <span className="px-2 text-[14px] font-semibold text-muted-foreground">{count}</span>
      )}
    </span>
  );
}

// Jumps to the comments with the number of comments.
export function CommentCountButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${BUTTON} border-hairline bg-white text-muted-foreground hover:bg-input-fill`}>
      <MessageCircle size={18} aria-hidden />
      Comment{count > 0 ? ` (${count})` : ""}
    </button>
  );
}

// Save / Saved (bookmark) button.
export function SaveButton({ saved, busy, onToggle }: { saved: boolean; busy?: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      aria-pressed={saved}
      className={`${BUTTON} ${saved ? "border-destructive/40 bg-error-tint text-destructive" : "border-hairline bg-white text-muted-foreground hover:bg-input-fill"}`}
    >
      {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Bookmark size={18} fill={saved ? "currentColor" : "none"} aria-hidden />}
      {saved ? "Saved" : "Save"}
    </button>
  );
}

// Opens the Share window.
export function ShareButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`${BUTTON} border-hairline bg-white text-muted-foreground hover:bg-input-fill`}>
      <Share2 size={18} aria-hidden />
      Share
    </button>
  );
}
