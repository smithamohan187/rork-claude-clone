"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchGlobalTier } from "@/lib/api/services/rewardTier.service";
import { toPlainMessage } from "@/lib/errors";

// The person's points and tier (same cache entry as the Rewards page).
export function useRewardTier(enabled: boolean) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["reward-tier", user?.profile_id ?? "member"],
    queryFn: fetchGlobalTier,
    enabled,
  });
  return {
    tier: query.data ?? null,
    isLoading: query.isPending && enabled,
    error: query.isError ? toPlainMessage(query.error, "Could not load your reward tier.") : null,
    retry: () => query.refetch(),
  };
}
