"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchLikers, type LikeContentType } from "@/lib/api/services/likes.service";
import { toPlainMessage } from "@/lib/errors";

const PAGE_SIZE = 20;

// The people who liked one offer, event or post, a page at a time. Nothing loads until `enabled` (the list is opened).
export function useLikers(contentType: LikeContentType, contentId: string, enabled: boolean) {
  const query = useInfiniteQuery({
    queryKey: ["likers", contentType, contentId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchLikers(contentType, contentId, PAGE_SIZE, pageParam),
    getNextPageParam: (lastPage, allPages) => (lastPage.length === PAGE_SIZE ? allPages.length * PAGE_SIZE : undefined),
    enabled,
  });
  return {
    likers: query.data?.pages.flat() ?? [],
    isLoading: enabled && query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load the list of likes.") : null,
    retry: () => query.refetch(),
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
  };
}
