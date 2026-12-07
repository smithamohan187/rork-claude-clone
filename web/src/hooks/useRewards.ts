"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchPointsHistory, fetchPointsSummary } from "@/lib/api/services/points.service";
import { fetchGlobalTier } from "@/lib/api/services/rewardTier.service";
import { toPlainMessage } from "@/lib/errors";

// Data for the Rewards page: three separate reads, so one failing does not blank the others.
// `enabled` is false for business accounts (they have no rewards page).
export function useRewards(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const summary = useQuery({
    queryKey: ["points-summary", viewer],
    queryFn: fetchPointsSummary,
    enabled,
  });
  const tier = useQuery({
    queryKey: ["reward-tier", viewer],
    queryFn: fetchGlobalTier,
    enabled,
  });
  const history = useQuery({
    queryKey: ["points-history", viewer],
    queryFn: () => fetchPointsHistory(),
    enabled,
  });

  return {
    summary: summary.data ?? null,
    summaryLoading: summary.isPending,
    summaryError: summary.isError ? toPlainMessage(summary.error, "Could not load your points.") : null,
    retrySummary: () => summary.refetch(),

    tier: tier.data ?? null,
    tierLoading: tier.isPending,
    tierError: tier.isError ? toPlainMessage(tier.error, "Could not load your reward tier.") : null,
    retryTier: () => tier.refetch(),

    history: history.data ?? [],
    historyLoading: history.isPending,
    historyError: history.isError ? toPlainMessage(history.error, "Could not load your activity.") : null,
    retryHistory: () => history.refetch(),
  };
}
