"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Compass, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useFeed, useNearEnd } from "@/hooks/useFeed";
import { fetchBusinessCategories } from "@/lib/api/services/categories.service";
import { Avatar } from "@/components/detail/Avatar";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";
import { FeedCard } from "./FeedCard";
import { FeedSkeleton } from "./FeedSkeleton";
import { RecommendedCard } from "./RecommendedCard";

const HEADINGS: Record<string, string> = {
  location_recommendations: "Popular near you",
  top_rated: "Trending on TouchPoints",
  category_recommendations: "Businesses you may like",
};

const CHIP =
  "min-h-11 shrink-0 cursor-pointer rounded-full border px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40";

// Home feed (web version of app/(tabs)/feed/personalised.tsx): offers, events and posts from the
// businesses you follow, newest first, as a grid of cards, with category chips, a search box and
// more cards loading as you scroll. A business account has no feed: it goes to its dashboard.
// Not on the web: hero banner, value-proposition strip, business nudge, full-screen viewer and
// the community / personalised / notification sub-feeds (see PORTING.md).
export function FeedView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const [chip, setChip] = useState("trending");
  const [search, setSearch] = useState("");
  const [endNode, setEndNode] = useState<HTMLDivElement | null>(null);

  // "Trending" and "Saved" show everything; a category chip asks the server for that category.
  const category = chip === "trending" || chip === "saved" ? "" : chip;
  const feed = useFeed(category, Boolean(user) && !isBusiness);
  const categories = useQuery({
    queryKey: ["feed-categories"],
    queryFn: fetchBusinessCategories,
    staleTime: 5 * 60_000,
    enabled: Boolean(user) && !isBusiness,
  });

  // Business accounts see their dashboard where the app shows the feed.
  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  useNearEnd(endNode, feed.loadMore);

  if (authLoading || !user || isBusiness) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Loading…</main>;
  }

  const q = search.trim().toLowerCase();
  const shown = feed.items.filter((i) => {
    if (chip === "saved" && !i.is_saved) return false;
    if (!q) return true;
    return [i.business_name, i.title, i.content ?? ""].some((t) => t.toLowerCase().includes(q));
  });
  const heading = feed.mode && feed.mode !== "feed" ? HEADINGS[feed.mode] : null;

  return (
    <main className="mx-auto flex w-full max-w-[860px] flex-1 flex-col gap-6 bg-white px-0 py-4 md:px-6 md:py-6 lg:max-w-[1000px] lg:flex-row lg:items-start lg:justify-center">
      <div className="flex w-full min-w-0 flex-1 flex-col gap-4 lg:max-w-[600px]">
      <div className="flex flex-col gap-3 px-3 md:flex-row md:items-end md:justify-between md:px-1">
        <div>
          <h1 className="text-[22px] font-bold text-foreground">{heading ?? "My News Feed"}</h1>
          {feed.mode === "feed" ? <p className="text-[14px] text-muted-foreground">Offers, events and posts from the businesses you follow.</p> : null}
        </div>
        <div className="flex w-full items-center gap-2 rounded-xl bg-input-fill px-3 focus-within:ring-4 focus-within:ring-primary/40 md:max-w-[240px]">
          <Search size={18} aria-hidden className="shrink-0 text-placeholder" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your feed"
            aria-label="Search your feed"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-placeholder"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-hairline px-3 pb-3 md:px-1" role="group" aria-label="Filter the feed">
        {[{ id: "trending", name: "Trending" }, { id: "saved", name: "Saved" }, ...(categories.data ?? [])].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChip(c.id)}
            aria-pressed={chip === c.id}
            className={`${CHIP} ${chip === c.id ? "border-brand-dark bg-brand-dark text-white" : "border-hairline bg-white text-foreground hover:bg-light-green"}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {feed.isLoading ? (
        <FeedSkeleton />
      ) : feed.errorMessage ? (
        <SectionError message={feed.errorMessage} onRetry={feed.retry} />
      ) : feed.mode === "feed" ? (
        <>
          {shown.length === 0 ? (
            <EmptyBox
              title={q ? "Nothing matches your search" : chip === "saved" ? "Nothing saved here yet" : category ? "Nothing in this category" : "Your feed is empty"}
              hint={q ? "Try a different word." : chip === "saved" ? "Save an offer, event or post and it shows up here." : "There are no current offers, events or posts from the businesses you follow."}
              icon={<Compass className="text-brand-dark" aria-hidden />}
            />
          ) : (
            <ul className="flex flex-col">
              {shown.map((item) => (
                <FeedCard key={`${item.item_type}-${item.item_id}`} item={item} />
              ))}
            </ul>
          )}
          <div ref={setEndNode} aria-hidden className="h-px" />
          {feed.isLoadingMore ? <SectionLoading label="Loading more..." /> : null}
          {feed.loadMoreError ? <SectionError message={feed.loadMoreError} onRetry={feed.loadMore} /> : null}
          {feed.hasMore && !feed.isLoadingMore && !feed.loadMoreError ? (
            <button
              type="button"
              onClick={feed.loadMore}
              className="mx-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-6 text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              Load more
            </button>
          ) : null}
        </>
      ) : feed.recommendations.length > 0 ? (
        <>
          <p className="mx-3 rounded-xl bg-light-green px-4 py-3 md:mx-1 text-[14px] text-brand-dark">
            You are not following any businesses yet. Subscribe to some below and their offers, events and posts will show up here.
          </p>
          {feed.subscribeError ? <SectionError message={feed.subscribeError} /> : null}
          <ul className="flex flex-col">
            {feed.recommendations.map((b) => (
              <RecommendedCard key={b.id} business={b} busy={feed.subscribingId === b.id} onSubscribe={() => feed.subscribe(b.id)} />
            ))}
          </ul>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <EmptyBox title="Welcome to TouchPoints" hint="Find businesses, subscribe, and their offers, events and posts will appear here." icon={<Compass className="text-brand-dark" aria-hidden />} />
          <Link
            href="/businesses"
            className="flex min-h-11 cursor-pointer items-center rounded-full bg-brand-dark px-6 text-[15px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            Explore businesses
          </Link>
        </div>
      )}
      </div>

      {/* Right-hand column (large screens): suggestions that are already loaded, no extra requests. */}
      {feed.mode === "feed" && feed.recommendations.length > 0 ? (
        <aside className="hidden w-[320px] shrink-0 lg:block">
          <h2 className="mb-3 text-[15px] font-bold text-foreground">Suggestions for you</h2>
          <ul className="flex flex-col gap-3">
            {feed.recommendations.slice(0, 5).map((b) => (
              <li key={b.id} className="flex items-center gap-3">
                <Avatar name={b.name} url={b.logo_url} size={36} />
                <Link href={`/business-profile/${b.id}`} className="min-w-0 flex-1 truncate text-[14px] font-semibold text-foreground hover:underline">{b.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </main>
  );
}

