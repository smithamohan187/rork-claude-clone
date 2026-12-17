import { apiClient } from "../client";

// The numbers shown on a business account's profile page (GET /businesses/me/dashboard-summary).
export interface DashboardSummary {
  subscriber_count: number;
  active_offer_count: number;
  upcoming_event_count: number;
  post_count: number;
  total_redemption_count: number;
  // Set-up progress (the dashboard checklist)
  onboarding_complete: boolean;
  profile_complete: boolean;
  invite_count: number;
  has_rewards: boolean;
  subscription_status: "active" | "cancelled" | "expired" | "trial" | null;
}

// Loads the business's headline numbers.
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const result = await apiClient.get<DashboardSummary>("/businesses/me/dashboard-summary");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your business numbers");
  return result.data;
}

// The date the signed-in business was created (GET /businesses/me).
export async function fetchMyBusinessSince(): Promise<string | null> {
  const result = await apiClient.get<{ created_at?: string }>("/businesses/me");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your business");
  return result.data.created_at ?? null;
}
