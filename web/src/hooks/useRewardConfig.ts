"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyBusiness } from "@/lib/api/services/invites.service";
import {
  createPrize,
  deletePrize,
  fetchRewardConfig,
  saveRewardConfig,
  updatePrize,
  type PrizeFields,
  type RewardConfig,
} from "@/lib/api/services/rewardConfig.service";
import { toPlainMessage } from "@/lib/errors";

// Points setup and prize catalog (web version of the data side of app/reward-configuration.tsx).
export function useRewardConfig() {
  const { user, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const isBusiness = user?.profile_type === "business";
  const enabled = Boolean(user) && isBusiness;

  const business = useQuery({ queryKey: ["my-business", viewer], queryFn: fetchMyBusiness, enabled, retry: false });
  const businessId = business.data?.id ?? null;
  const config = useQuery({
    queryKey: ["reward-config", viewer, businessId],
    queryFn: () => fetchRewardConfig(businessId as string),
    enabled: Boolean(businessId),
    staleTime: 0,
  });

  // "Add rewards & prizes" on the dashboard checklist depends on these.
  async function refreshEverywhere() {
    await queryClient.invalidateQueries({ queryKey: ["reward-config"] });
    await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
  }
  const saveConfig = useMutation({ mutationFn: (c: RewardConfig) => saveRewardConfig(businessId as string, c), onSuccess: refreshEverywhere });
  const savePrize = useMutation({
    mutationFn: ({ id, fields }: { id: string | null; fields: PrizeFields }) => (id ? updatePrize(id, fields) : createPrize(fields)),
    onSuccess: refreshEverywhere,
  });
  const removePrize = useMutation({ mutationFn: (id: string) => deletePrize(id), onSuccess: refreshEverywhere });

  const loadFailed = business.isError || config.isError;
  return {
    authLoading,
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && !loadFailed && (business.isPending || (Boolean(businessId) && config.isPending))),
    hasBusiness: Boolean(businessId) || business.isPending,
    loadError: loadFailed ? toPlainMessage(business.error ?? config.error, "Could not load your reward configuration.") : null,
    retry: () => {
      void business.refetch();
      void config.refetch();
    },
    config: config.data?.config ?? null,
    prizes: config.data?.rewards ?? [],
    saveConfig: (c: RewardConfig) => saveConfig.mutateAsync(c),
    savingConfig: saveConfig.isPending,
    savePrize: (id: string | null, fields: PrizeFields) => savePrize.mutateAsync({ id, fields }),
    savingPrize: savePrize.isPending,
    removePrize: (id: string) => removePrize.mutateAsync(id),
    removingId: removePrize.isPending ? removePrize.variables : undefined,
  };
}
