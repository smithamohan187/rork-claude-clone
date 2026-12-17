"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessAnalytics, type AnalyticsPeriod } from "@/lib/api/services/analytics.service";
import { toPlainMessage } from "@/lib/errors";

// The analytics numbers for the last 7, 30 or 90 days (web version of hooks/useBusinessAnalytics.ts).
export function useBusinessAnalytics(period: AnalyticsPeriod) {
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const query = useQuery({
    queryKey: ["business-analytics", user?.profile_id ?? "nobody", period],
    queryFn: () => fetchBusinessAnalytics(period),
    enabled: Boolean(user) && isBusiness,
    staleTime: 60_000,
    retry: false,
  });
  return {
    authLoading,
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && query.isPending),
    data: query.data ?? null,
    error: query.isError ? toPlainMessage(query.error, "Failed to load analytics") : null,
    retry: () => query.refetch(),
    isRefreshing: query.isFetching && !query.isPending,
  };
}
