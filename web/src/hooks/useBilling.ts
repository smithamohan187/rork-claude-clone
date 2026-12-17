"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  cancelSubscription,
  createCheckoutSession,
  fetchMySubscription,
  fetchPlans,
} from "@/lib/api/services/billing.service";
import { toPlainMessage } from "@/lib/errors";

// Plans, the current subscription, starting checkout and cancelling (web version of hooks/useBillingSettings.ts
// and hooks/useSubscriptionCheckout.ts). Business accounts only.
export function useBilling() {
  const { user, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const isBusiness = user?.profile_type === "business";
  const viewer = user?.profile_id ?? "nobody";
  const enabled = Boolean(user) && isBusiness;

  const plans = useQuery({ queryKey: ["billing-plans"], queryFn: fetchPlans, enabled, staleTime: 5 * 60_000 });
  const subscription = useQuery({ queryKey: ["billing-subscription", viewer], queryFn: fetchMySubscription, enabled, staleTime: 0 });

  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [startingPlanId, setStartingPlanId] = useState<string | null>(null);

  // Sends the whole browser to Stripe. Nothing runs after this succeeds: the page is leaving.
  async function startCheckout(planId: string) {
    setCheckoutError(null);
    setStartingPlanId(planId);
    try {
      const origin = window.location.origin;
      const url = await createCheckoutSession(planId, `${origin}/checkout/success`, `${origin}/checkout/cancel`);
      window.location.assign(url);
    } catch (err) {
      setStartingPlanId(null);
      setCheckoutError(toPlainMessage(err, "Could not start checkout. Please try again."));
    }
  }

  const cancel = useMutation({
    mutationFn: cancelSubscription,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["billing-subscription"] });
      await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
    },
  });

  return {
    authLoading,
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && (plans.isPending || subscription.isPending) && !plans.isError && !subscription.isError),
    loadError: plans.isError || subscription.isError ? toPlainMessage(plans.error ?? subscription.error, "Could not load your plans.") : null,
    retry: () => {
      void plans.refetch();
      void subscription.refetch();
    },
    plans: plans.data ?? [],
    subscription: subscription.data ?? null,
    isLive: subscription.data?.status === "active" || subscription.data?.status === "trial",
    startCheckout,
    startingPlanId,
    checkoutError,
    cancel: () => cancel.mutate(),
    isCancelling: cancel.isPending,
    cancelError: cancel.isError ? toPlainMessage(cancel.error, "Could not cancel your subscription.") : null,
  };
}
