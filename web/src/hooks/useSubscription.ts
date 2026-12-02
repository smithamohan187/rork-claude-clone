"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  getSubscriptionStatus,
  subscribeToBusiness,
  unsubscribeFromBusiness,
} from "@/lib/api/services/subscription.service";
import { toPlainMessage } from "@/lib/errors";

// Subscribe / unsubscribe for one business, with the current state. After a change the
// business (subscriber count) and the directory ("Subscribed" flags) are loaded again.
export function useSubscription(businessId: string, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();

  const statusQuery = useQuery({
    queryKey: ["subscription", viewer, businessId],
    queryFn: () => getSubscriptionStatus(businessId),
    enabled,
  });

  const toggle = useMutation({
    mutationFn: async (subscribe: boolean) => {
      if (subscribe) await subscribeToBusiness(businessId);
      else await unsubscribeFromBusiness(businessId);
      return subscribe;
    },
    onSuccess: (subscribed) => {
      queryClient.setQueryData(["subscription", viewer, businessId], subscribed);
      queryClient.invalidateQueries({ queryKey: ["business-profile", viewer, businessId] });
      queryClient.invalidateQueries({ queryKey: ["directory"] });
    },
  });

  return {
    isSubscribed: statusQuery.data ?? false,
    statusLoading: enabled && statusQuery.isPending,
    isToggling: toggle.isPending,
    errorMessage: toggle.isError ? toPlainMessage(toggle.error, "Something went wrong. Please try again.") : null,
    subscribe: () => toggle.mutate(true),
    unsubscribe: () => toggle.mutate(false),
  };
}
