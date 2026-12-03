"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CornerDownRight, Loader2, ThumbsUp, Trash2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useComments } from "@/hooks/useComments";
import { fetchReplies, type Comment, type CommentContentType } from "@/lib/api/services/comments.service";
import { toggleLike } from "@/lib/api/services/likes.service";
import { relativeDate } from "@/components/business-profile/format";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";
import { toPlainMessage } from "@/lib/errors";
import { Avatar } from "./Avatar";

// Same rule as the backend (comments.validation.js): 1 to 2000 characters.
const COMMENT_MAX_LENGTH = 2000;
const schema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Please write something before posting.")
    .max(COMMENT_MAX_LENGTH, `Please keep your comment under ${COMMENT_MAX_LENGTH} characters.`),
});
type CommentFormValues = z.infer<typeof schema>;

const LINK_BUTTON =
  "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-2 text-[13px] font-semibold outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

// Comments of an offer, event or post: write a comment, reply, like, delete your own, and load more.
// `itemKey` is the cache key of the item, so its comment count is refreshed after a change.
// `canModerate` is true for the business owner, who may delete any comment on their own content.
export function CommentsSection({
  contentType,
  contentId,
  itemKey,
  commentCount,
  canModerate,
}: {
  contentType: CommentContentType;
  contentId: string;
  itemKey: readonly unknown[];
  commentCount: number;
  canModerate: boolean;
}) {
  const { user } = useAuth();
  const myProfileId = user?.profile_id ?? null;
  const list = useComments(contentType, contentId, itemKey);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState } = useForm<CommentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { body: "" },
  });

  // Sends the comment (or reply) and clears the box when it worked.
  const onSubmit = handleSubmit(async ({ body }) => {
    setFormError(null);
    try {
      await list.post(body, replyTo?.id);
      reset({ body: "" });
      setReplyTo(null);
    } catch (err) {
      setFormError(toPlainMessage(err, "Could not post your comment. Please try again."));
    }
  });

  // A deleted comment stays visible (as a grey note) only while it still has replies under it.
  const visible = list.comments.filter((c) => !c.is_deleted || (c.replies ?? []).some((r) => !r.is_deleted));

  return (
    <section id="comments" aria-labelledby="comments-title" className="scroll-mt-20">
      <h2 id="comments-title" className="mb-4 text-[20px] font-bold text-foreground">
        Comments{commentCount > 0 ? ` (${commentCount})` : ""}
      </h2>

      <form onSubmit={onSubmit} noValidate className="mb-6 flex flex-col gap-2">
        {replyTo ? (
          <p className="flex items-center justify-between gap-2 rounded-xl bg-light-green px-3 py-2 text-[13px] text-brand-dark">
            <span className="min-w-0 truncate">Replying to {replyTo.display_name ?? "User"}</span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label="Cancel reply"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              <X size={16} aria-hidden />
            </button>
          </p>
        ) : null}
        <label htmlFor="comment-body" className="sr-only">
          {replyTo ? "Write a reply" : "Write a comment"}
        </label>
        <textarea
          id="comment-body"
          rows={3}
          placeholder={replyTo ? "Write a reply..." : "Write a comment..."}
          aria-invalid={Boolean(formState.errors.body)}
          className="w-full resize-y rounded-xl bg-input-fill px-4 py-3 text-[15px] text-foreground outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-invalid:ring-2 aria-invalid:ring-destructive"
          {...register("body")}
        />
        {formState.errors.body ? (
          <p role="alert" className="text-[13px] text-destructive">
            {formState.errors.body.message}
          </p>
        ) : null}
        {formError ? (
          <p role="alert" className="rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
            {formError}
          </p>
        ) : null}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={formState.isSubmitting}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {formState.isSubmitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
            {formState.isSubmitting ? "Posting..." : replyTo ? "Post reply" : "Post comment"}
          </button>
        </div>
      </form>

      {list.isLoading ? (
        <SectionLoading label="Loading comments..." />
      ) : list.errorMessage ? (
        <SectionError message={list.errorMessage} onRetry={list.retry} />
      ) : visible.length === 0 ? (
        <EmptyBox title="No comments yet" hint="Be the first to share what you think." />
      ) : (
        <ul className="flex flex-col divide-y divide-hairline">
          {visible.map((c) => (
            <li key={c.id} className="py-4 first:pt-0">
              <CommentRow
                comment={c}
                myProfileId={myProfileId}
                canModerate={canModerate}
                onReply={(target) => {
                  setReplyTo(target);
                  document.getElementById("comment-body")?.focus();
                }}
                onDelete={list.remove}
              />
            </li>
          ))}
        </ul>
      )}

      {list.hasMore ? (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={list.loadMore}
            disabled={list.isLoadingMore}
            className="min-h-11 cursor-pointer rounded-full border border-brand-dark/40 px-6 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {list.isLoadingMore ? "Loading..." : "Show more comments"}
          </button>
        </div>
      ) : null}
    </section>
  );
}

// One comment with its replies (one level deep, like the app).
function CommentRow({
  comment,
  myProfileId,
  canModerate,
  onReply,
  onDelete,
}: {
  comment: Comment;
  myProfileId: string | null;
  canModerate: boolean;
  onReply: (c: Comment) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  // Replies that were loaded with "View more replies" (the first ones come with the comment).
  const [extraReplies, setExtraReplies] = useState<Comment[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [repliesError, setRepliesError] = useState<string | null>(null);

  const embedded = comment.replies ?? [];
  const shownReplies = [...embedded, ...extraReplies.filter((r) => !embedded.some((e) => e.id === r.id))].filter((r) => !r.is_deleted);
  const hiddenCount = Math.max(0, (comment.reply_count ?? 0) - (embedded.length + extraReplies.filter((r) => !embedded.some((e) => e.id === r.id)).length));

  // Loads the next replies of this comment.
  async function loadMoreReplies() {
    setLoadingReplies(true);
    setRepliesError(null);
    try {
      const already = embedded.length + extraReplies.length;
      const more = await fetchReplies(comment.id, 20, already);
      setExtraReplies((prev) => [...prev, ...more]);
    } catch (err) {
      setRepliesError(toPlainMessage(err, "Could not load replies."));
    } finally {
      setLoadingReplies(false);
    }
  }

  return (
    <div>
      <SingleComment comment={comment} myProfileId={myProfileId} canModerate={canModerate} onReply={onReply} onDelete={onDelete} />
      {shownReplies.length > 0 || hiddenCount > 0 ? (
        <div className="mt-3 ml-5 flex flex-col gap-4 border-l-2 border-hairline pl-4 sm:ml-12">
          {shownReplies.map((r) => (
            <SingleComment key={r.id} comment={r} isReply myProfileId={myProfileId} canModerate={canModerate} onReply={onReply} onDelete={onDelete} />
          ))}
          {hiddenCount > 0 ? (
            <button type="button" onClick={loadMoreReplies} disabled={loadingReplies} className={`${LINK_BUTTON} self-start text-brand-dark`}>
              {loadingReplies ? "Loading..." : `View ${hiddenCount} more ${hiddenCount === 1 ? "reply" : "replies"}`}
            </button>
          ) : null}
          {repliesError ? (
            <p role="alert" className="text-[13px] text-destructive">
              {repliesError}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// The text, name, time and buttons (Like, Reply, Delete) of one comment or reply.
function SingleComment({
  comment,
  isReply = false,
  myProfileId,
  canModerate,
  onReply,
  onDelete,
}: {
  comment: Comment;
  isReply?: boolean;
  myProfileId: string | null;
  canModerate: boolean;
  onReply: (c: Comment) => void;
  onDelete: (id: string) => Promise<void>;
}) {
  const isMine = Boolean(myProfileId) && comment.profile_id === myProfileId;
  const canDelete = !comment.is_deleted && (isMine || canModerate);
  const [liked, setLiked] = useState(comment.liked_by_me ?? false);
  const [likeCount, setLikeCount] = useState(comment.like_count ?? 0);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Like or unlike the comment: the number changes at once and goes back if the server says no.
  async function onLike() {
    const wasLiked = liked;
    const wasCount = likeCount;
    setError(null);
    setLiked(!wasLiked);
    setLikeCount(Math.max(0, wasCount + (wasLiked ? -1 : 1)));
    try {
      const res = await toggleLike("comment", comment.id);
      setLiked(res.liked);
      setLikeCount(res.like_count);
    } catch (err) {
      setLiked(wasLiked);
      setLikeCount(wasCount);
      setError(toPlainMessage(err, "Could not update your like."));
    }
  }

  // Deletes the comment after the visitor confirmed.
  async function confirmDelete() {
    setDeleting(true);
    setError(null);
    try {
      await onDelete(comment.id);
    } catch (err) {
      setError(toPlainMessage(err, "Could not delete the comment."));
      setDeleting(false);
      setConfirming(false);
    }
  }

  const name = comment.display_name ?? "User";
  return (
    <div className="flex gap-3">
      <Avatar name={comment.is_deleted ? null : name} url={comment.is_deleted ? null : comment.avatar_url} size={isReply ? 30 : 38} />
      <div className="min-w-0 flex-1">
        {comment.is_deleted ? (
          <p className="text-[14px] text-placeholder italic">[comment deleted]</p>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[14px] font-bold break-words text-foreground">{name}</span>
              <span className="text-[12px] text-placeholder">{relativeDate(comment.created_at)}</span>
            </p>
            <p className="mt-0.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap text-foreground">{comment.body}</p>
            <div className="mt-1 -ml-2 flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={onLike}
                aria-pressed={liked}
                className={`${LINK_BUTTON} ${liked ? "text-brand-dark" : "text-muted-foreground"}`}
              >
                <ThumbsUp size={14} fill={liked ? "currentColor" : "none"} aria-hidden />
                Like{likeCount > 0 ? ` (${likeCount})` : ""}
              </button>
              {!isReply ? (
                <button type="button" onClick={() => onReply(comment)} className={`${LINK_BUTTON} text-muted-foreground`}>
                  <CornerDownRight size={14} aria-hidden />
                  Reply
                </button>
              ) : null}
              {canDelete && !confirming ? (
                <button type="button" onClick={() => setConfirming(true)} className={`${LINK_BUTTON} text-destructive`}>
                  <Trash2 size={14} aria-hidden />
                  Delete
                </button>
              ) : null}
            </div>
            {confirming ? (
              <div role="alertdialog" aria-label="Delete this comment?" className="mt-1 flex flex-wrap items-center gap-2 rounded-xl bg-error-tint px-3 py-2 text-[13px]">
                <span className="font-semibold text-destructive">Delete this comment?</span>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="min-h-9 cursor-pointer rounded-full bg-destructive px-4 font-semibold text-white outline-none focus-visible:ring-4 focus-visible:ring-destructive/40 disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={deleting}
                  className="min-h-9 cursor-pointer rounded-full px-4 font-semibold text-foreground outline-none hover:bg-white focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  Cancel
                </button>
              </div>
            ) : null}
            {error ? (
              <p role="alert" className="mt-1 text-[13px] text-destructive">
                {error}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
