"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchDashboardSummary, fetchMyBusinessSince } from "@/lib/api/services/businessDashboard.service";
import { toPlainMessage } from "@/lib/errors";

// The numbers on a business account's profile page: subscribers, posts, redemptions and the date it started.
export function useBusinessAccountStats(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const summary = useQuery({ queryKey: ["business-summary", viewer], queryFn: fetchDashboardSummary, enabled });
  const since = useQuery({ queryKey: ["business-since", viewer], queryFn: fetchMyBusinessSince, enabled });
  return {
    summary: summary.data ?? null,
    since: since.data ?? null,
    isLoading: enabled && summary.isPending,
    error: summary.isError ? toPlainMessage(summary.error, "Could not load your business numbers.") : null,
    retry: () => summary.refetch(),
  };
}
