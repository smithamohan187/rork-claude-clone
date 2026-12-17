"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Bell, Eye, Flame, Tag, CalendarDays, MapPin, XCircle, FileText, Film, Heart, Megaphone, MessageCircle, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyPosts } from "@/hooks/useMyPosts";
import { useMyOffers, type OfferFilter } from "@/hooks/useMyOffers";
import { useMyEvents, type EventFilter } from "@/hooks/useMyEvents";
import { useToast } from "@/hooks/useToast";
import { isBusinessUnlocked } from "@/hooks/useBusinessDashboard";
import { fetchDashboardSummary } from "@/lib/api/services/businessDashboard.service";
import type { MyPost, PostType } from "@/lib/api/services/posts.service";
import type { MyOffer } from "@/lib/api/services/offers.service";
import type { MyEvent } from "@/lib/api/services/events.service";
import { isOwnerPageReady } from "@/lib/ownerPages";
import { toPlainMessage } from "@/lib/errors";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";

const TYPE_ICON: Record<PostType, typeof Megaphone> = { promotion: Megaphone, announcement: Bell, general: FileText };
const TYPE_LABEL: Record<PostType, string> = { promotion: "Promotion", announcement: "Announcement", general: "General" };
const LOCK_MESSAGE = "Complete your business profile and start your Stripe trial to unlock this.";
const ACTION = "flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

function dateText(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function PostRow({ post, busy, onToggle, onDelete }: { post: MyPost; busy: boolean; onToggle: () => void; onDelete: () => void }) {
  const Icon = TYPE_ICON[post.post_type ?? "general"];
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline sm:flex-row md:p-5">
      <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-input-fill sm:h-28 sm:w-40">
        {post.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture
          <img src={post.image_url} alt="" className="size-full object-cover" loading="lazy" />
        ) : post.video_url ? (
          <Film size={28} className="text-muted-foreground" aria-label="This post has a video" />
        ) : (
          <Icon size={28} className="text-muted-foreground" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          <span className="flex items-center gap-1 rounded-full bg-light-green px-2.5 py-0.5 font-semibold text-brand-dark"><Icon size={12} aria-hidden />{TYPE_LABEL[post.post_type ?? "general"]}</span>
          {!post.is_active ? <span className="rounded-full bg-hairline px-2.5 py-0.5 font-semibold">Disabled</span> : null}
          <span>{dateText(post.created_at)}</span>
        </div>
        <h3 className="mt-1 text-[16px] font-bold break-words">{post.title}</h3>
        <p className="mt-0.5 line-clamp-2 text-[14px] break-words text-muted-foreground">{post.content}</p>
        <p className="mt-2 flex items-center gap-4 text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1"><Heart size={14} aria-hidden />{post.like_count}<span className="sr-only"> likes</span></span>
          <span className="flex items-center gap-1"><MessageCircle size={14} aria-hidden />{post.comment_count}<span className="sr-only"> comments</span></span>
        </p>
        {confirming ? (
          <div role="alertdialog" aria-label={`Delete ${post.title}`} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
            <span className="mr-auto font-semibold">Delete this post for good?</span>
            <button type="button" onClick={() => setConfirming(false)} className={`${ACTION} text-muted-foreground hover:bg-white`}>Keep it</button>
            <button type="button" disabled={busy} onClick={onDelete} className={`${ACTION} bg-destructive text-white hover:bg-destructive/90`}>Delete</button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-1">
            <Link href={`/posts/${post.id}`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Eye size={15} aria-hidden />View</Link>
            <Link href={`/posts/${post.id}/edit`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Pencil size={15} aria-hidden />Edit</Link>
            <button type="button" disabled={busy} onClick={onToggle} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Power size={15} aria-hidden />{post.is_active ? "Disable" : "Enable"}</button>
            <button type="button" disabled={busy} onClick={() => setConfirming(true)} className={`${ACTION} text-destructive hover:bg-error-tint`}><Trash2 size={15} aria-hidden />Delete</button>
          </div>
        )}
      </div>
    </li>
  );
}

// The Posts tab: filter, list, and the actions on each post.
function PostsTab({ unlocked, toast }: { unlocked: boolean; toast: (m: string) => void }) {
  const [filter, setFilter] = useState<"active" | "disabled">("active");
  const p = useMyPosts(filter);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>, done: string, failed: string) {
    setActionError(null);
    try {
      await fn();
      toast(done);
    } catch (err) {
      setActionError(toPlainMessage(err, failed));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Which posts" className="flex gap-2">
        {(["active", "disabled"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`min-h-10 cursor-pointer rounded-full px-5 text-[14px] font-semibold capitalize outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${filter === k ? "bg-brand-dark text-white" : "bg-input-fill text-muted-foreground hover:bg-light-green/60"}`}>
            {k}
          </button>
        ))}
      </div>
      {actionError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{actionError}</p> : null}
      {p.error ? (
        <SectionError message={p.error} onRetry={p.retry} />
      ) : p.isLoading ? (
        <SectionLoading label="Loading your posts" />
      ) : p.posts.length === 0 ? (
        <EmptyBox
          title={filter === "active" ? "No posts yet" : "No disabled posts"}
          hint={filter === "active" ? (unlocked ? "Share news with your subscribers: write your first post." : LOCK_MESSAGE) : "Posts you disable are kept here and can be enabled again."}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {p.posts.map((post) => (
            <PostRow
              key={post.id}
              post={post}
              busy={p.busyId === post.id}
              onToggle={() => run(() => p.setActive(post.id, !post.is_active), `"${post.title}" ${post.is_active ? "disabled" : "enabled"}`, post.is_active ? "Failed to disable post" : "Failed to enable post")}
              onDelete={() => run(() => p.remove(post.id), `"${post.title}" deleted`, "Failed to delete post")}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

const OFFER_LABEL: Record<string, string> = { promotion: "Promotion", discount: "Discount", flash_sale: "Flash Sale" };

function dayRange(o: MyOffer): string {
  if (!o.starts_at && !o.expires_at) return "";
  return `${o.starts_at ? dateText(o.starts_at) : "…"} – ${o.expires_at ? dateText(o.expires_at) : "…"}`;
}

function OfferRow({ offer, busy, onToggle, onDelete }: { offer: MyOffer; busy: boolean; onToggle: () => void; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const status = offer.effective_status;
  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline sm:flex-row md:p-5">
      <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-input-fill sm:h-28 sm:w-40">
        {offer.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture
          <img src={offer.image_url} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <Tag size={28} className="text-muted-foreground" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          <span className="rounded-full bg-light-green px-2.5 py-0.5 font-semibold text-brand-dark">
            {offer.offer_type === "discount" && offer.discount_value != null ? `${offer.discount_value}% off` : OFFER_LABEL[offer.offer_type ?? "promotion"]}
          </span>
          {offer.is_hot ? <span className="flex items-center gap-1 rounded-full bg-error-tint px-2.5 py-0.5 font-semibold text-destructive"><Flame size={12} aria-hidden />Hot</span> : null}
          {status !== "active" ? <span className="rounded-full bg-hairline px-2.5 py-0.5 font-semibold capitalize">{status}</span> : null}
          <span>{dayRange(offer)}</span>
        </div>
        <h3 className="mt-1 text-[16px] font-bold break-words">{offer.title}</h3>
        {offer.description ? <p className="mt-0.5 line-clamp-2 text-[14px] break-words text-muted-foreground">{offer.description}</p> : null}
        <p className="mt-2 flex flex-wrap items-center gap-4 text-[13px] text-muted-foreground">
          <span>{offer.total_redemptions}{offer.max_redemptions ? ` / ${offer.max_redemptions}` : ""} redeemed</span>
          <span className="flex items-center gap-1"><Heart size={14} aria-hidden />{offer.like_count}<span className="sr-only"> likes</span></span>
          <span className="flex items-center gap-1"><MessageCircle size={14} aria-hidden />{offer.comment_count}<span className="sr-only"> comments</span></span>
        </p>
        {confirming ? (
          <div role="alertdialog" aria-label={`Delete ${offer.title}`} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
            <span className="mr-auto font-semibold">Delete this offer for good?</span>
            <button type="button" onClick={() => setConfirming(false)} className={`${ACTION} text-muted-foreground hover:bg-white`}>Keep it</button>
            <button type="button" disabled={busy} onClick={onDelete} className={`${ACTION} bg-destructive text-white hover:bg-destructive/90`}>Delete</button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-1">
            <Link href={`/offers/${offer.id}`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Eye size={15} aria-hidden />View</Link>
            <Link href={`/offers/${offer.id}/edit`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Pencil size={15} aria-hidden />Edit</Link>
            <button type="button" disabled={busy} onClick={onToggle} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Power size={15} aria-hidden />{status === "disabled" ? "Enable" : "Disable"}</button>
            <button type="button" disabled={busy} onClick={() => setConfirming(true)} className={`${ACTION} text-destructive hover:bg-error-tint`}><Trash2 size={15} aria-hidden />Delete</button>
          </div>
        )}
      </div>
    </li>
  );
}

// The Offers tab: filter, list, and the actions on each offer.
function OffersTab({ unlocked, toast }: { unlocked: boolean; toast: (m: string) => void }) {
  const [filter, setFilter] = useState<OfferFilter>("active");
  const o = useMyOffers(filter);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>, done: string, failed: string) {
    setActionError(null);
    try {
      await fn();
      toast(done);
    } catch (err) {
      setActionError(toPlainMessage(err, failed));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Which offers" className="flex flex-wrap gap-2">
        {(["active", "expired", "disabled"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`min-h-10 cursor-pointer rounded-full px-5 text-[14px] font-semibold capitalize outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${filter === k ? "bg-brand-dark text-white" : "bg-input-fill text-muted-foreground hover:bg-light-green/60"}`}>
            {k}
          </button>
        ))}
      </div>
      {actionError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{actionError}</p> : null}
      {o.error ? (
        <SectionError message={o.error} onRetry={o.retry} />
      ) : o.isLoading ? (
        <SectionLoading label="Loading your offers" />
      ) : o.offers.length === 0 ? (
        <EmptyBox
          title={filter === "active" ? "No offers yet" : filter === "expired" ? "No expired offers" : "No disabled offers"}
          hint={filter === "active" ? (unlocked ? "Reward your subscribers: create your first offer." : LOCK_MESSAGE) : filter === "expired" ? "Offers whose end date has passed appear here." : "Offers you disable are kept here and can be enabled again."}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {o.offers.map((offer) => (
            <OfferRow
              key={offer.id}
              offer={offer}
              busy={o.busyId === offer.id}
              onToggle={() => run(() => o.setStatus(offer.id, offer.effective_status === "disabled" ? "active" : "disabled"), `"${offer.title}" ${offer.effective_status === "disabled" ? "enabled" : "disabled"}`, offer.effective_status === "disabled" ? "Cannot enable this offer" : "Failed to disable offer")}
              onDelete={() => run(() => o.remove(offer.id), `"${offer.title}" deleted`, "Failed to delete offer")}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function whenText(e: MyEvent): string {
  const start = new Date(e.starts_at);
  const day = start.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
  const time = start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${day}, ${time}`;
}

function EventRow({ event, busy, onCancel, onDelete }: { event: MyEvent; busy: boolean; onCancel: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState<"cancel" | "delete" | null>(null);
  const status = event.effective_status;
  return (
    <li className="flex flex-col gap-3 rounded-[20px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline sm:flex-row md:p-5">
      <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-input-fill sm:h-28 sm:w-40">
        {event.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture
          <img src={event.image_url} alt="" className="size-full object-cover" loading="lazy" />
        ) : (
          <CalendarDays size={28} className="text-muted-foreground" aria-hidden />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
          <span className="rounded-full bg-light-green px-2.5 py-0.5 font-semibold text-brand-dark">{event.event_type ?? "In Person"}</span>
          {event.is_hot ? <span className="flex items-center gap-1 rounded-full bg-error-tint px-2.5 py-0.5 font-semibold text-destructive"><Flame size={12} aria-hidden />Hot</span> : null}
          {status !== "upcoming" ? <span className="rounded-full bg-hairline px-2.5 py-0.5 font-semibold capitalize">{status}</span> : null}
          <span>{event.is_free ? "Free" : event.price ?? ""}</span>
        </div>
        <h3 className="mt-1 text-[16px] font-bold break-words">{event.title}</h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-[14px] text-muted-foreground"><CalendarDays size={14} aria-hidden />{whenText(event)}</p>
        {event.location ? <p className="flex items-center gap-1.5 text-[14px] break-words text-muted-foreground"><MapPin size={14} className="shrink-0" aria-hidden />{event.location}</p> : null}
        <p className="mt-2 flex items-center gap-4 text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1"><Heart size={14} aria-hidden />{event.like_count}<span className="sr-only"> likes</span></span>
          <span className="flex items-center gap-1"><MessageCircle size={14} aria-hidden />{event.comment_count}<span className="sr-only"> comments</span></span>
        </p>
        {confirm ? (
          <div role="alertdialog" aria-label={confirm === "cancel" ? `Cancel ${event.title}` : `Delete ${event.title}`} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
            <span className="mr-auto font-semibold">{confirm === "cancel" ? "Are you sure you want to cancel this event? This cannot be undone." : "Delete this event for good?"}</span>
            <button type="button" onClick={() => setConfirm(null)} className={`${ACTION} text-muted-foreground hover:bg-white`}>Keep Event</button>
            <button type="button" disabled={busy} onClick={confirm === "cancel" ? onCancel : onDelete} className={`${ACTION} bg-destructive text-white hover:bg-destructive/90`}>{confirm === "cancel" ? "Cancel Event" : "Delete"}</button>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap gap-1">
            <Link href={`/events/${event.id}`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Eye size={15} aria-hidden />View</Link>
            <Link href={`/events/${event.id}/edit`} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Pencil size={15} aria-hidden />Edit</Link>
            {status === "upcoming" ? <button type="button" disabled={busy} onClick={() => setConfirm("cancel")} className={`${ACTION} text-destructive hover:bg-error-tint`}><XCircle size={15} aria-hidden />Cancel</button> : null}
            {status !== "upcoming" ? <button type="button" disabled={busy} onClick={() => setConfirm("delete")} className={`${ACTION} text-destructive hover:bg-error-tint`}><Trash2 size={15} aria-hidden />Delete</button> : null}
          </div>
        )}
      </div>
    </li>
  );
}

// The Events tab: filter, list, and cancel / delete.
function EventsTab({ unlocked, toast }: { unlocked: boolean; toast: (m: string) => void }) {
  const [filter, setFilter] = useState<EventFilter>("upcoming");
  const o = useMyEvents(filter);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>, done: string, failed: string) {
    setActionError(null);
    try {
      await fn();
      toast(done);
    } catch (err) {
      setActionError(toPlainMessage(err, failed));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Which events" className="flex flex-wrap gap-2">
        {(["upcoming", "past", "cancelled"] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`min-h-10 cursor-pointer rounded-full px-5 text-[14px] font-semibold capitalize outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${filter === k ? "bg-brand-dark text-white" : "bg-input-fill text-muted-foreground hover:bg-light-green/60"}`}>
            {k}
          </button>
        ))}
      </div>
      {actionError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{actionError}</p> : null}
      {o.error ? (
        <SectionError message={o.error} onRetry={o.retry} />
      ) : o.isLoading ? (
        <SectionLoading label="Loading your events" />
      ) : o.events.length === 0 ? (
        <EmptyBox
          title={filter === "upcoming" ? "No upcoming events" : filter === "past" ? "No past events" : "No cancelled events"}
          hint={filter === "upcoming" ? (unlocked ? "Bring your community together: create your first event." : LOCK_MESSAGE) : filter === "past" ? "Events whose date has passed appear here." : "Events you cancel are kept here."}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {o.events.map((event) => (
            <EventRow
              key={event.id}
              event={event}
              busy={o.busyId === event.id}
              onCancel={() => run(() => o.cancel(event.id), `"${event.title}" cancelled`, "Failed to cancel event")}
              onDelete={() => run(() => o.remove(event.id), `"${event.title}" deleted`, "Failed to delete event")}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// "Content" (web version of app/(tabs)/content.tsx): the business's posts, offers and events. Posts are live;
// offers and events appear here as their pages are ported.
export function ContentView() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const toast = useToast(true);
  const summary = useQuery({ queryKey: ["business-summary", user?.profile_id ?? "nobody"], queryFn: fetchDashboardSummary, enabled: Boolean(user) && isBusiness, staleTime: 0 });
  const unlocked = isBusinessUnlocked(summary.data ?? null);
  const [lockNote, setLockNote] = useState(false);

  // Customers have no content to manage.
  useEffect(() => {
    if (!authLoading && user && !isBusiness) router.replace("/feed");
  }, [authLoading, user, isBusiness, router]);

  const tabs = [
    { key: "offers", label: "Offers", href: "/offers/new" },
    { key: "events", label: "Events", href: "/events/new" },
    { key: "posts", label: "Posts", href: "/posts/new" },
  ];
  const requested = params.get("tab");
  const tab = requested === "offers" || requested === "events" ? requested : "posts";
  const current = tabs.find((t) => t.key === tab)!;
  const tabReady = tab === "posts" || isOwnerPageReady(`/business/content/${tab}`);

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="Back to your dashboard" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="mr-auto text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Content</h1>
        {tabReady && isOwnerPageReady(current.href) ? (
          unlocked ? (
            <Link href={current.href} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-dark px-5 text-[14px] font-bold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40">
              <Plus size={16} aria-hidden /> Create {current.label.slice(0, -1)}
            </Link>
          ) : (
            <button type="button" onClick={() => setLockNote(true)} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-dark/60 px-5 text-[14px] font-bold text-white outline-none focus-visible:ring-4 focus-visible:ring-primary/40">
              <Plus size={16} aria-hidden /> Create {current.label.slice(0, -1)}
            </button>
          )
        ) : null}
      </div>
      {lockNote ? <p role="status" className="rounded-xl bg-input-fill px-4 py-3 text-[14px]">{LOCK_MESSAGE}</p> : null}

      <nav aria-label="Kind of content" className="flex gap-2 rounded-full bg-input-fill p-1">
        {tabs.map((t) => {
          const ready = t.key === "posts" || isOwnerPageReady(`/business/content/${t.key}`);
          const here = t.key === tab;
          if (!ready) {
            return (
              <span key={t.key} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-placeholder">
                {t.label}<span className="rounded-full bg-hairline px-2 py-0.5 text-[10px]">Coming soon</span>
              </span>
            );
          }
          return (
            <Fragment key={t.key}>
              <Link href={`/business/content?tab=${t.key}`} aria-current={here ? "page" : undefined} className={`flex min-h-10 flex-1 items-center justify-center rounded-full text-[14px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${here ? "bg-white text-brand-dark shadow" : "text-muted-foreground hover:text-foreground"}`}>
                {t.label}
              </Link>
            </Fragment>
          );
        })}
      </nav>

      {isBusiness && tab === "posts" ? <PostsTab unlocked={unlocked} toast={toast.show} /> : null}
      {isBusiness && tab === "offers" ? <OffersTab unlocked={unlocked} toast={toast.show} /> : null}
      {isBusiness && tab === "events" ? <EventsTab unlocked={unlocked} toast={toast.show} /> : null}
      {!isBusiness ? <SectionLoading label="Loading" /> : null}

      {toast.message ? (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#262626] px-5 py-3 text-[14px] text-white shadow-lg">{toast.message}</div>
      ) : null}
    </main>
  );
}
