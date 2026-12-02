import { apiClient } from "../client";

// Is the signed-in profile subscribed to this business?
export async function getSubscriptionStatus(businessId: string): Promise<boolean> {
  const result = await apiClient.get<{ isSubscribed: boolean }>("/subscriptions/status", {
    query: { business_id: businessId },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to check subscription");
  return result.data.isSubscribed;
}

// Subscribes the signed-in profile (the backend also gives any welcome points).
export async function subscribeToBusiness(businessId: string): Promise<void> {
  const result = await apiClient.post("/subscriptions/subscribe", { business_id: businessId });
  if (!result.success) throw new Error(result.error ?? "Could not subscribe");
}

// Ends the subscription.
export async function unsubscribeFromBusiness(businessId: string): Promise<void> {
  const result = await apiClient.post("/subscriptions/unsubscribe", { business_id: businessId });
  if (!result.success) throw new Error(result.error ?? "Could not unsubscribe");
}
