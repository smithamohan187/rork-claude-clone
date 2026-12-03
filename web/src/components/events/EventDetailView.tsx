"use client";

import { useState } from "react";
import { Calendar, Check, Flame, MapPin, Share2 } from "lucide-react";
import { useEvent } from "@/hooks/useEvent";
import { useBusinessSummary } from "@/hooks/useBusinessSummary";
import { useSubscription } from "@/hooks/useSubscription";
import { useLike } from "@/hooks/useLike";
import { useSaveToggle } from "@/hooks/useSaveToggle";
import { toggleSaveEvent } from "@/lib/api/services/savedEvent.service";
import { formatTime } from "@/components/business-profile/format";
import { Panel } from "@/components/business-profile/parts";
import { BusinessStrip } from "@/components/detail/BusinessStrip";
import { CommentsSection } from "@/components/detail/CommentsSection";
import { BackButton, DetailHero, DetailNotAvailable, DetailShell, DetailSkeleton } from "@/components/detail/DetailParts";
import { CommentCountButton, LikeButton, SaveButton } from "@/components/detail/EngagementButtons";
import { LikersDialog } from "@/components/detail/LikersDialog";
import { formatEventPrice, formatLongDay } from "@/lib/contentFormat";

const STATUS_STYLE: Record<string, string> = {
  upcoming: "bg-[#1D9E75]",
  cancelled: "bg-destructive",
  past: "bg-[#6B7280]",
};

// Event page (web version of app/view-event.tsx): the picture and details on the left, the business,
// date, place and Subscribe on the right (under the details on phones), then likes and comments.
// Not on the web yet: a map for the address and the share link domain (see PORTING.md).
export function EventDetailView({ id }: { id: string }) {
  const { event, itemKey, isLoading, errorMessage, retry } = useEvent(id);
  const { business } = useBusinessSummary(event?.business_id);
  const sub = useSubscription(event?.business_id ?? "", Boolean(event) && !event?.is_owner);
  const like = useLike("event", id, itemKey);
  const save = useSaveToggle(itemKey, () => toggleSaveEvent(id));
  const [likersOpen, setLikersOpen] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  if (isLoading) return <DetailSkeleton />;

  if (errorMessage || !event) {
    // A missing event, or an address that is not an event id at all, is "not available" (no technical text shown).
    const notFound = /not found|invalid input/i.test(errorMessage ?? "");
    return (
      <DetailNotAvailable
        title="Event not available"
        hint="This event may have been removed or is no longer accessible."
        message={notFound ? null : errorMessage}
        onRetry={retry}
        backHref="/businesses"
        backLabel="Go back"
      />
    );
  }

  const status = event.effective_status;

  // Shares the event as text (the app shares the same sentence): the browser's share sheet when there is one, else copies it.
  async function shareEvent() {
    if (!event) return;
    const loc = event.location ? ` at ${event.location}` : "";
    const biz = business ? ` by ${business.name}` : "";
    const text = `${event.title}${biz} on ${formatLongDay(event.starts_at)} at ${formatTime(event.starts_at)}${loc}. Check it out on TouchPoints!`;
    if (typeof navigator.share === "function" && navigator.canShare?.({ text })) {
      try {
        await navigator.share({ text });
        setShareNote("Event shared!");
        return;
      } catch (err) {
        // Closing the share sheet is not an error; any other problem falls back to copying.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareNote("Event details copied to the clipboard.");
    } catch {
      setShareNote("Could not share this event. Please try again.");
    }
  }

  return (
    <DetailShell>
      <BackButton fallbackHref={`/business-profile/${event.business_id}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:items-start">
        {/* Picture and title */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1">
          <DetailHero src={event.image_url} alt={event.title} icon="calendar">
            <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold tracking-wide text-white capitalize ${STATUS_STYLE[status] ?? STATUS_STYLE.past}`}>
              {status}
            </span>
          </DetailHero>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 flex-1 text-[26px] leading-tight font-bold break-words text-foreground sm:text-[30px]">{event.title}</h1>
            {event.is_hot ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-3 py-1 text-[13px] font-bold text-[#E8590C]">
                <Flame size={14} aria-hidden />
                Hot
              </span>
            ) : null}
            {event.is_free ? (
              <span className="rounded-full bg-[#E1F5EE] px-3 py-1 text-[13px] font-bold text-[#0F6E56]">Free</span>
            ) : event.price ? (
              <span className="rounded-full bg-light-green px-3 py-1 text-[13px] font-bold text-brand-dark">{formatEventPrice(event.price)}</span>
            ) : null}
          </div>
        </div>

        {/* Facts and Subscribe: right column on desktop, under the title on phones */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Panel title="About this event">
            {business ? <BusinessStrip business={business} /> : <div className="h-12 animate-pulse rounded-xl bg-input-fill" aria-hidden />}

            <div className="mt-4 flex flex-col gap-4 border-t border-hairline pt-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-light-green text-brand-dark">
                  <Calendar size={16} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] text-muted-foreground">Date &amp; time</p>
                  <p className="text-[15px] font-semibold break-words text-foreground">{formatLongDay(event.starts_at)}</p>
                  <p className="text-[14px] text-foreground">
                    {formatTime(event.starts_at)}
                    {event.ends_at ? ` - ${formatTime(event.ends_at)}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#E1F5EE] text-[#1D9E75]">
                  <MapPin size={16} aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] text-muted-foreground">Location</p>
                  <p className="text-[15px] font-semibold break-words text-foreground">{event.location || "-"}</p>
                </div>
              </div>

              {status === "cancelled" ? (
                <p role="status" className="rounded-xl bg-destructive px-3 py-3 text-center text-[14px] font-bold text-white">
                  This event has been cancelled
                </p>
              ) : status === "past" ? (
                <p role="status" className="rounded-xl bg-input-fill px-3 py-3 text-center text-[14px] font-bold text-muted-foreground">
                  This event has ended
                </p>
              ) : null}
            </div>

            {/* Subscribe (like the app: not for the owner) */}
            <div className="mt-4 border-t border-hairline pt-4">
              {event.is_owner ? (
                <p className="rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">
                  This is your event. Editing and cancelling events are done in the TouchPoints app for now.
                </p>
              ) : sub.statusLoading ? (
                <div className="h-11 animate-pulse rounded-full bg-input-fill" aria-label="Checking your subscription" />
              ) : sub.isSubscribed ? (
                <p className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-light-green px-5 text-[15px] font-bold text-brand-dark">
                  <Check size={16} aria-hidden /> You are subscribed
                </p>
              ) : (
                <div className="rounded-xl bg-light-green p-4">
                  <p className="text-[14px] font-medium text-foreground">
                    Subscribe to {business?.name ?? "this business"} to get exclusive access to events like this and earn reward points.
                  </p>
                  <button
                    type="button"
                    onClick={sub.subscribe}
                    disabled={sub.isToggling}
                    className="mt-3 min-h-11 w-full cursor-pointer rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sub.isToggling ? "Subscribing..." : "Subscribe Now"}
                  </button>
                </div>
              )}
              {sub.errorMessage ? (
                <p role="alert" className="mt-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                  {sub.errorMessage}
                </p>
              ) : null}
            </div>

            <div className="mt-4 border-t border-hairline pt-4">
              <button
                type="button"
                onClick={shareEvent}
                className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-brand-dark bg-white px-6 text-[15px] font-bold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <Share2 size={16} aria-hidden />
                Share Event
              </button>
              {shareNote ? (
                <p role="status" className="mt-2 text-center text-[13px] text-muted-foreground">
                  {shareNote}
                </p>
              ) : null}
            </div>
          </Panel>
        </aside>

        {/* Description, tags, likes and comments */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-2">
          {event.description ? (
            <div>
              <h2 className="mb-2 text-[12px] font-bold tracking-wider text-brand-dark">ABOUT THIS EVENT</h2>
              <p className="text-[16px] leading-relaxed break-words whitespace-pre-wrap text-foreground/90">{event.description}</p>
            </div>
          ) : null}

          {event.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Tags">
              {event.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-input-fill px-3 py-1 text-[13px] font-semibold break-all text-muted-foreground">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LikeButton
                liked={event.liked_by_me}
                count={event.like_count}
                disabled={event.is_owner || like.isBusy}
                onToggle={like.toggle}
                onShowLikers={() => setLikersOpen(true)}
              />
              <CommentCountButton count={event.comment_count} onClick={() => document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" })} />
              <span className="ml-auto">
                <SaveButton saved={event.is_saved} busy={save.isBusy} onToggle={save.toggle} />
              </span>
            </div>
            {like.errorMessage || save.errorMessage ? (
              <p role="alert" className="mt-3 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                {like.errorMessage ?? save.errorMessage}
              </p>
            ) : null}
          </div>

          <CommentsSection contentType="event" contentId={id} itemKey={itemKey} commentCount={event.comment_count} canModerate={event.is_owner} />
        </div>
      </div>

      <LikersDialog open={likersOpen} onClose={() => setLikersOpen(false)} contentType="event" contentId={id} count={event.like_count} />
    </DetailShell>
  );
}
