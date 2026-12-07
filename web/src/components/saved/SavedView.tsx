"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, Calendar, FileText, Heart, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSavedItems } from "@/hooks/useSavedItems";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import { EventCard, FavouriteCard, OfferCard, PostCard, isEventUpcoming } from "./SavedCards";

type TabKey = "favourites" | "offers" | "events" | "posts";

const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: "favourites", label: "Favourites", icon: Heart },
  { key: "offers", label: "Saved Offers", icon: Bookmark },
  { key: "events", label: "Events", icon: Calendar },
  { key: "posts", label: "Posts", icon: FileText },
];

// What each tab says when it has nothing in it (same wording as the app), and where its button goes.
const EMPTY: Record<TabKey, { title: string; hint: string; cta: string; href: string; icon: LucideIcon }> = {
  favourites: { title: "No favourites yet", hint: "Tap the heart on any business page to save it here", cta: "Explore Businesses", href: "/businesses", icon: Heart },
  offers: { title: "No saved offers", hint: "Tap the bookmark on any offer to save it for later", cta: "Explore Feed", href: "/feed", icon: Bookmark },
  events: { title: "No events yet", hint: "Events you save will appear here", cta: "Explore Feed", href: "/feed", icon: Calendar },
  posts: { title: "No saved posts", hint: "Tap the bookmark on any post to save it here", cta: "Explore Feed", href: "/feed", icon: FileText },
};

const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3";

// Placeholder cards while a list loads.
function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading your bookmarks" className={`${GRID} animate-pulse`}>
      {[0, 1, 2].map((i) => <div key={i} className="h-40 rounded-[20px] bg-input-fill" />)}
    </div>
  );
}

// A small heading above a group of cards ("UPCOMING").
function GroupLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-[12px] font-bold tracking-[0.8px] text-brand-dark uppercase">{children}</h2>;
}

// "Bookmarks" (web version of app/saved-activity.tsx): the customer's favourite businesses and saved
// offers, events and posts, one tab each. A business account has no Bookmarks in the app, so it is sent to its dashboard.
export function SavedView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const [tab, setTab] = useState<TabKey>("favourites");
  const saved = useSavedItems(Boolean(user) && !isBusiness);

  // Business accounts see their dashboard where the app would show Bookmarks.
  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  const lists = { favourites: saved.businesses, offers: saved.offers, events: saved.events, posts: saved.posts };
  const current = lists[tab];
  const waiting = authLoading || !user || isBusiness;
  const empty = EMPTY[tab];
  const EmptyIcon = empty.icon;

  const upcoming = saved.events.items.filter(isEventUpcoming);
  const past = saved.events.items.filter((e) => !isEventUpcoming(e));

  let body: ReactNode;
  if (waiting || current.isLoading) body = <ListSkeleton />;
  else if (current.errorMessage) body = <SectionError message={current.errorMessage} onRetry={current.retry} />;
  else if (current.items.length === 0) {
    body = (
      <div className="flex flex-col items-center gap-5">
        <div className="w-full max-w-xl">
          <EmptyBox icon={<EmptyIcon size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />} title={empty.title} hint={empty.hint} />
        </div>
        <Link
          href={empty.href}
          className="flex min-h-11 cursor-pointer items-center rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          {empty.cta}
        </Link>
      </div>
    );
  } else if (tab === "favourites") {
    body = <ul className={GRID}>{saved.businesses.items.map((b) => <FavouriteCard key={b.id} item={b} onRemove={saved.businesses.remove} />)}</ul>;
  } else if (tab === "offers") {
    body = <ul className={GRID}>{saved.offers.items.map((o) => <OfferCard key={o.id} item={o} onRemove={saved.offers.remove} />)}</ul>;
  } else if (tab === "posts") {
    body = <ul className={GRID}>{saved.posts.items.map((p) => <PostCard key={p.id} item={p} onRemove={saved.posts.remove} />)}</ul>;
  } else {
    body = (
      <div className="flex flex-col gap-6">
        {upcoming.length > 0 ? (
          <section className="flex flex-col gap-3">
            <GroupLabel>Upcoming</GroupLabel>
            <ul className={GRID}>{upcoming.map((e) => <EventCard key={e.id} item={e} onRemove={saved.events.remove} />)}</ul>
          </section>
        ) : null}
        {past.length > 0 ? (
          <section className="flex flex-col gap-3">
            <GroupLabel>Past events</GroupLabel>
            <ul className={GRID}>{past.map((e) => <EventCard key={e.id} item={e} onRemove={saved.events.remove} />)}</ul>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to Profile"
          className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">Bookmarks</h1>
      </div>

      {/* Tabs: pills that wrap onto a second line on narrow screens, so nothing is cut off at 320px */}
      <div role="tablist" aria-label="Bookmark types" className="flex flex-wrap gap-2">
        {TABS.map(({ key, label, icon: Icon }) => {
          const active = tab === key;
          const count = waiting || lists[key].isLoading || lists[key].errorMessage ? null : lists[key].items.length;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`saved-tab-${key}`}
              aria-selected={active}
              aria-controls="saved-panel"
              onClick={() => setTab(key)}
              className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-[14px] outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
                active ? "bg-brand-dark font-bold text-white" : "bg-input-fill font-medium text-muted-foreground hover:bg-light-green"
              }`}
            >
              <Icon size={15} fill={active && key === "favourites" ? "currentColor" : "none"} aria-hidden />
              {label}
              {count ? <span className={`rounded-full px-2 text-[12px] font-bold ${active ? "bg-white/20" : "bg-white text-brand-dark"}`}>{count}</span> : null}
            </button>
          );
        })}
      </div>

      {saved.actionError ? (
        <p role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">
          {saved.actionError}
          <button type="button" onClick={saved.clearActionError} className="min-h-11 shrink-0 cursor-pointer px-2 font-semibold underline outline-none focus-visible:ring-4 focus-visible:ring-primary/40">
            Dismiss
          </button>
        </p>
      ) : null}

      <div id="saved-panel" role="tabpanel" aria-labelledby={`saved-tab-${tab}`}>
        {body}
      </div>
    </main>
  );
}
