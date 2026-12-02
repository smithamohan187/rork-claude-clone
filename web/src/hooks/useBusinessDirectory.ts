"use client";

import { useInfiniteQuery, useQuery, keepPreviousData } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessDirectory, fetchDirectoryCategories } from "@/lib/api/services/businessDirectory.service";
import { toPlainMessage } from "@/lib/errors";

// Data and logic for the business directory (signed-in visitors only, like the app): search,
// category filter and "load more". Search and category come from the address, so they arrive
// as plain arguments.
export function useBusinessDirectory({ search, category }: { search: string; category: string }) {
  // Each signed-in profile sees its own "Subscribed" flags, so keep their data apart.
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const categoriesQuery = useQuery({
    queryKey: ["directory-categories"],
    queryFn: fetchDirectoryCategories,
    staleTime: 5 * 60_000,
  });

  const listQuery = useInfiniteQuery({
    queryKey: ["directory", viewer, search, category],
    queryFn: ({ pageParam }) => fetchBusinessDirectory({ search, category, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((sum, p) => sum + p.businesses.length, 0);
      return loaded < last.total && last.businesses.length > 0 ? last.page + 1 : undefined;
    },
    placeholderData: keepPreviousData,
  });

  const pages = listQuery.data?.pages ?? [];
  const businesses = pages.flatMap((p) => p.businesses);

  return {
    businesses,
    total: pages[0]?.total ?? 0,
    categories: categoriesQuery.data ?? [],
    // true only while there is nothing at all to show yet
    isLoading: listQuery.isPending,
    // true while a refresh is running behind what is already on screen
    isRefreshing: listQuery.isFetching && !listQuery.isFetchingNextPage && !listQuery.isPending,
    isLoadingMore: listQuery.isFetchingNextPage,
    hasMore: listQuery.hasNextPage,
    errorMessage: listQuery.isError ? toPlainMessage(listQuery.error, "Could not load businesses.") : null,
    loadMore: () => listQuery.fetchNextPage(),
    retry: () => listQuery.refetch(),
  };
}
