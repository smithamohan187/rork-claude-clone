"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchRedeemableRewards, redeemReward, type RedeemResult } from "@/lib/api/services/coupons.service";
import { toPlainMessage } from "@/lib/errors";

// Rewards of one business and the redeem action. `enabled` is true only while the pop-up is open.
// After a redeem (or a refused one) the points, activity, tier, coupons and rewards are loaded again.
export function useRedeem(businessId: string | null, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();

  const rewards = useQuery({
    queryKey: ["redeemable-rewards", viewer, businessId],
    queryFn: () => fetchRedeemableRewards(businessId as string),
    enabled: enabled && Boolean(businessId),
    // Balances change, so always ask again when the pop-up opens.
    staleTime: 0,
  });

  // Loads everything that depends on the points balance again.
  function refreshAfterRedeem() {
    queryClient.invalidateQueries({ queryKey: ["points-summary", viewer] });
    queryClient.invalidateQueries({ queryKey: ["points-history", viewer] });
    queryClient.invalidateQueries({ queryKey: ["reward-tier", viewer] });
    queryClient.invalidateQueries({ queryKey: ["my-coupons", viewer] });
    queryClient.invalidateQueries({ queryKey: ["redeemable-rewards", viewer, businessId] });
  }

  const redeem = useMutation<RedeemResult, Error, string>({
    mutationFn: (rewardId) => redeemReward(businessId as string, rewardId),
    onSuccess: refreshAfterRedeem,
    // A refused redeem (for example "Insufficient points") means the balance on screen was old.
    onError: refreshAfterRedeem,
  });

  return {
    rewards: rewards.data ?? [],
    isLoading: enabled && rewards.isPending,
    errorMessage: rewards.isError ? toPlainMessage(rewards.error, "Could not load the rewards.") : null,
    retry: () => rewards.refetch(),
    redeem: redeem.mutateAsync,
    isRedeeming: redeem.isPending,
    redeemError: redeem.isError ? toPlainMessage(redeem.error, "Could not redeem this reward.") : null,
    clearRedeemError: () => redeem.reset(),
  };
}
