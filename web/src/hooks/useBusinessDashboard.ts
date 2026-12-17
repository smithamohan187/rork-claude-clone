"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchDashboardSummary } from "@/lib/api/services/businessDashboard.service";
import { FEED_PAGE_SIZE, fetchRecentActivity, fetchRecentRedemptions } from "@/lib/api/services/dashboardFeed.service";
import { fetchMyBusiness } from "@/lib/api/services/invites.service";
import { toPlainMessage } from "@/lib/errors";

// Whether the owner may post content and invite customers yet: the profile is finished AND the Stripe trial
// (or a paid plan) has started. The server enforces the same rule.
export function isBusinessUnlocked(summary: { onboarding_complete: boolean; subscription_status: string | null } | null): boolean {
  return Boolean(summary?.onboarding_complete) && (summary?.subscription_status === "trial" || summary?.subscription_status === "active");
}

// Everything on the business dashboard (web version of hooks/useBusinessDashboard.ts, useRecentActivity.ts and
// useRecentRedemptions.ts): the numbers and set-up progress, the business itself, and two lists that load
// 20 at a time.
export function useBusinessDashboard() {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "nobody";
  const enabled = Boolean(user) && user?.profile_type === "business";

  const summary = useQuery({ queryKey: ["business-summary", viewer], queryFn: fetchDashboardSummary, enabled, staleTime: 0 });
  const business = useQuery({ queryKey: ["my-business", viewer], queryFn: fetchMyBusiness, enabled, retry: false });

  const activity = useInfiniteQuery({
    queryKey: ["dashboard-activity", viewer],
    queryFn: ({ pageParam }) => fetchRecentActivity(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.length === FEED_PAGE_SIZE ? all.length * FEED_PAGE_SIZE : undefined),
    enabled,
    staleTime: 0,
  });
  const redemptions = useInfiniteQuery({
    queryKey: ["dashboard-redemptions", viewer],
    queryFn: ({ pageParam }) => fetchRecentRedemptions(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.length === FEED_PAGE_SIZE ? all.length * FEED_PAGE_SIZE : undefined),
    enabled,
    staleTime: 0,
  });

  return {
    summary: summary.data ?? null,
    summaryError: summary.isError ? toPlainMessage(summary.error, "Could not load your business numbers.") : null,
    retrySummary: () => summary.refetch(),
    businessId: business.data?.id ?? null,
    businessName: business.data?.name ?? null,
    unlocked: isBusinessUnlocked(summary.data ?? null),
    activity: {
      items: activity.data?.pages.flat() ?? [],
      isLoading: activity.isPending,
      errorMessage: activity.isError ? toPlainMessage(activity.error, "Could not load recent activity.") : null,
      hasMore: Boolean(activity.hasNextPage),
      isLoadingMore: activity.isFetchingNextPage,
      loadMore: () => activity.fetchNextPage(),
      retry: () => activity.refetch(),
    },
    redemptions: {
      items: redemptions.data?.pages.flat() ?? [],
      isLoading: redemptions.isPending,
      errorMessage: redemptions.isError ? toPlainMessage(redemptions.error, "Could not load redemptions.") : null,
      hasMore: Boolean(redemptions.hasNextPage),
      isLoadingMore: redemptions.isFetchingNextPage,
      loadMore: () => redemptions.fetchNextPage(),
      retry: () => redemptions.refetch(),
    },
  };
}
