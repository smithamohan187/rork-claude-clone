"use client";

import { useEffect } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchFeed, FEED_PAGE_SIZE, type FeedItem } from "@/lib/api/services/feed.service";
import { subscribeToBusiness } from "@/lib/api/services/subscription.service";
import { toPlainMessage } from "@/lib/errors";

// Offers that have run out and events that have started are never shown to customers
// (the server already leaves them out; this is a second check for a page left open for hours).
function isStillCurrent(item: FeedItem, now: number): boolean {
  if (!item.relevant_date) return true;
  const t = new Date(item.relevant_date).getTime();
  if (Number.isNaN(t)) return true;
  return item.item_type === "post" ? true : t > now;
}

// Data and logic for the home feed: pages of offers, events and posts (newest first) for the
// chosen category, or suggested businesses when the person follows nobody yet.
export function useFeed(category: string, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();

  const query = useInfiniteQuery({
    queryKey: ["feed", viewer, category],
    queryFn: ({ pageParam }) => fetchFeed({ category: category || undefined, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, all) =>
      last.mode === "feed" && last.received === FEED_PAGE_SIZE
        ? all.reduce((sum, p) => sum + p.received, 0)
        : undefined,
    enabled,
    // Newest first across all loaded pages, without repeats, and only what is still current.
    select: (data) => {
      const now = Date.now();
      const seen = new Set<string>();
      const items = data.pages
        .flatMap((p) => p.items)
        .filter((i) => {
          const key = `${i.item_type}-${i.item_id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return isStillCurrent(i, now);
        })
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return { pages: data.pages, items };
    },
  });

  const pages = query.data?.pages ?? [];
  const mode = pages[0]?.mode ?? null;
  const items = query.data?.items ?? [];

  // Subscribing to a suggested business: afterwards the feed is loaded again (it now has content).
  const subscribe = useMutation({
    mutationFn: (businessId: string) => subscribeToBusiness(businessId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["directory"] });
    },
  });

  return {
    mode,
    items,
    recommendations: pages[0]?.recommendations ?? [],
    isLoading: enabled && query.isPending,
    isLoadingMore: query.isFetchingNextPage,
    hasMore: query.hasNextPage,
    errorMessage: query.isError && pages.length === 0 ? toPlainMessage(query.error, "Could not load your feed.") : null,
    loadMoreError: query.isError && pages.length > 0 ? toPlainMessage(query.error, "Could not load more.") : null,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
    },
    retry: () => query.refetch(),
    subscribe: (id: string) => subscribe.mutate(id),
    subscribingId: subscribe.isPending ? subscribe.variables : null,
    subscribeError: subscribe.isError ? toPlainMessage(subscribe.error, "Could not subscribe. Please try again.") : null,
  };
}

// Calls `onNear` when the element (an empty marker at the end of the list) scrolls into view:
// that is how the feed loads the next page without a button click.
export function useNearEnd(node: HTMLElement | null, onNear: () => void) {
  useEffect(() => {
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) onNear();
    }, { rootMargin: "400px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, onNear]);
}
