"use client";

import { useState } from "react";
import { Calendar } from "lucide-react";
import { usePost } from "@/hooks/usePost";
import { useBusinessSummary } from "@/hooks/useBusinessSummary";
import { useLike } from "@/hooks/useLike";
import { useSaveToggle } from "@/hooks/useSaveToggle";
import { toggleSavePost } from "@/lib/api/services/savedPost.service";
import { Panel } from "@/components/business-profile/parts";
import { BusinessStrip } from "@/components/detail/BusinessStrip";
import { CommentsSection } from "@/components/detail/CommentsSection";
import { BackButton, DetailHero, DetailNotAvailable, DetailShell, DetailSkeleton } from "@/components/detail/DetailParts";
import { CommentCountButton, LikeButton, SaveButton, ShareButton } from "@/components/detail/EngagementButtons";
import { ShareDialog } from "@/components/share/ShareDialog";
import { LikersDialog } from "@/components/detail/LikersDialog";
import { PostVideo } from "@/components/posts/PostMedia";
import { formatDay } from "@/lib/contentFormat";

// Post page (web version of app/view-post.tsx): picture or video and the text on the left, the business
// and date on the right (under the text on phones), then likes, Save and comments.
// Like the app, a single post has no locked state: anyone signed in who has the link sees it. Only the
// owner can open a disabled post (the backend answers "not found" to everybody else).
// Not on the web yet: sharing a post (the app screen has no share button either; the share link domain is #1 in PORTING.md).
export function PostDetailView({ id }: { id: string }) {
  const { post, itemKey, isLoading, errorMessage, retry } = usePost(id);
  const { business } = useBusinessSummary(post?.business_id);
  const like = useLike("post", id, itemKey);
  const save = useSaveToggle(itemKey, () => toggleSavePost(id));
  const [likersOpen, setLikersOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  if (isLoading) return <DetailSkeleton />;

  if (errorMessage || !post) {
    // A missing post, or an address that is not a post id at all, is "not available" (no technical text shown).
    const notFound = /not found|invalid input/i.test(errorMessage ?? "");
    return (
      <DetailNotAvailable
        title="Post not available"
        hint="This post may have been removed or is no longer accessible."
        message={notFound ? null : errorMessage}
        onRetry={retry}
        backHref="/businesses"
        backLabel="Go back"
      />
    );
  }

  return (
    <DetailShell>
      <BackButton fallbackHref={`/business-profile/${post.business_id}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:items-start">
        {/* Picture or video, and the title */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1">
          {post.video_url ? <PostVideo url={post.video_url} type={post.video_type} /> : <DetailHero src={post.image_url} alt={post.title} icon="post" />}
          <h1 className="text-[26px] leading-tight font-bold break-words text-foreground sm:text-[30px]">{post.title}</h1>
        </div>

        {/* The business and the date: right column on desktop, under the title on phones */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Panel title="About this post">
            {business ? <BusinessStrip business={business} /> : <div className="h-12 animate-pulse rounded-xl bg-input-fill" aria-hidden />}

            <div className="mt-4 flex flex-col gap-4 border-t border-hairline pt-4">
              <div className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-light-green text-brand-dark">
                  <Calendar size={16} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-muted-foreground">Posted</p>
                  <p className="text-[15px] font-semibold text-foreground">{formatDay(post.created_at)}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[12px] font-bold ${post.is_active ? "bg-light-green text-brand-dark" : "bg-input-fill text-muted-foreground"}`}
                >
                  {post.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              {post.is_owner ? (
                <p className="rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">
                  This is your post. Editing, disabling and deleting posts are done in the TouchPoints app for now.
                </p>
              ) : null}
            </div>
          </Panel>
        </aside>

        {/* Text, likes and comments */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-2">
          <p className="text-[16px] leading-relaxed break-words whitespace-pre-wrap text-foreground/90">{post.content}</p>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LikeButton
                liked={post.liked_by_me}
                count={post.like_count}
                disabled={post.is_owner || like.isBusy}
                onToggle={like.toggle}
                onShowLikers={() => setLikersOpen(true)}
              />
              <CommentCountButton count={post.comment_count} onClick={() => document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" })} />
              <ShareButton onClick={() => setShareOpen(true)} />
              <span className="ml-auto">
                <SaveButton saved={post.is_saved} busy={save.isBusy} onToggle={save.toggle} />
              </span>
            </div>
            {like.errorMessage || save.errorMessage ? (
              <p role="alert" className="mt-3 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                {like.errorMessage ?? save.errorMessage}
              </p>
            ) : null}
          </div>

          <CommentsSection contentType="post" contentId={id} itemKey={itemKey} commentCount={post.comment_count} canModerate={post.is_owner} />
        </div>
      </div>

      <ShareDialog
        target={shareOpen ? { contentType: "post", contentId: id, businessId: post.business_id, authorName: business?.name ?? "" } : null}
        onClose={() => setShareOpen(false)}
      />
      <LikersDialog open={likersOpen} onClose={() => setLikersOpen(false)} contentType="post" contentId={id} count={post.like_count} />
    </DetailShell>
  );
}
