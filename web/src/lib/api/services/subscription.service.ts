import { apiClient, resolveMediaUrl } from "../client";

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

// One business in "My Subscriptions" (GET /subscriptions/my-businesses).
export interface SubscribedBusiness {
  id: string;
  // The business's own profile: who a chat message is sent to.
  business_profile_id: string;
  name: string;
  description: string;
  cover_url: string | null;
  logo_url: string | null;
  category_name: string | null;
  subscribed_at: string;
  avg_rating: number;
  active_offer_count: number;
  points: number;
}

// Every business the signed-in profile follows, newest first. The database sends the rating as
// text, so the numbers are turned into real numbers here, and picture addresses are made complete.
export async function fetchSubscribedBusinesses(): Promise<SubscribedBusiness[]> {
  const result = await apiClient.get<SubscribedBusiness[]>("/subscriptions/my-businesses");
  if (!result.success) throw new Error(result.error ?? "Could not load your subscriptions");
  return (result.data ?? []).map((b) => ({
    ...b,
    description: b.description ?? "",
    cover_url: resolveMediaUrl(b.cover_url),
    logo_url: resolveMediaUrl(b.logo_url),
    avg_rating: Number(b.avg_rating) || 0,
    active_offer_count: Number(b.active_offer_count) || 0,
    points: Number(b.points) || 0,
  }));
}

// One subscriber of the signed-in business.
export interface BusinessMember {
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
  city?: string | null;
  subscribed_at?: string;
  current_balance?: number | null;
}

// The subscribers of the signed-in business (business accounts only).
export async function fetchMyBusinessMembers(): Promise<BusinessMember[]> {
  const result = await apiClient.get<BusinessMember[]>("/subscriptions/members");
  if (!result.success) throw new Error(result.error ?? "Could not load your members");
  return (result.data ?? []).map((m) => ({ ...m, avatar_url: resolveMediaUrl(m.avatar_url) }));
}

// Removes a subscriber from the signed-in business (they can subscribe again any time).
export async function removeMyBusinessMember(memberProfileId: string): Promise<void> {
  const result = await apiClient.delete("/subscriptions/members", { body: { member_profile_id: memberProfileId } });
  if (!result.success) throw new Error(result.error ?? "Could not remove this member");
}
