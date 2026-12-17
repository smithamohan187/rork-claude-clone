import { apiClient } from "../client";

// Plans and the business's subscription (web version of api/services/billingService.ts).
export interface SubscriptionPlan {
  id: string;
  name: string;
  price_monthly: number | string;
  price_cents: number | null;
  max_offers?: number | null;
  max_events?: number | null;
  max_subscribers?: number | null;
  can_broadcast: boolean;
  can_run_rewards: boolean;
  priority_listing: boolean;
}

export interface BusinessSubscription {
  id: string;
  business_id: string;
  plan_id: string;
  plan_name: string;
  status: "active" | "cancelled" | "expired" | "trial";
  current_period_end?: string | null;
}

export async function fetchPlans(): Promise<SubscriptionPlan[]> {
  const result = await apiClient.get<SubscriptionPlan[]>("/billing/plans");
  if (!result.success) throw new Error(result.error ?? "Could not load the plans");
  return result.data ?? [];
}

// null = the business has never had a subscription.
export async function fetchMySubscription(): Promise<BusinessSubscription | null> {
  const result = await apiClient.get<BusinessSubscription | null>("/billing/my-subscription");
  if (!result.success) throw new Error(result.error ?? "Could not load your subscription");
  // With no subscription the server sends data: null, which the shared client hands back as the whole
  // { success, data, error } envelope: only something with an id is a real subscription.
  return result.data && "id" in result.data ? result.data : null;
}

// Returns the Stripe-hosted checkout address; the browser is then sent there. Stripe comes back to successUrl
// (adding ?session_id=...) or cancelUrl.
export async function createCheckoutSession(planId: string, successUrl: string, cancelUrl: string): Promise<string> {
  const result = await apiClient.post<{ url: string }>("/billing/checkout-session", {
    plan_id: planId,
    success_url: successUrl,
    cancel_url: cancelUrl,
  });
  if (!result.success || !result.data?.url) throw new Error(result.error ?? "Could not start checkout");
  return result.data.url;
}

export interface VerifySessionResult {
  verified: boolean;
  subscription: BusinessSubscription | null;
}

// Confirms a finished checkout straight with Stripe (does not wait for Stripe's webhook).
export async function verifyCheckoutSession(sessionId: string): Promise<VerifySessionResult> {
  const result = await apiClient.get<VerifySessionResult>(`/billing/verify-session/${encodeURIComponent(sessionId)}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not confirm your checkout");
  return result.data;
}

export async function cancelSubscription(): Promise<BusinessSubscription> {
  const result = await apiClient.post<BusinessSubscription>("/billing/cancel");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not cancel your subscription");
  return result.data;
}
