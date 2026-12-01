import { apiClient } from '@/api/client';

export interface DashboardSummary {
  subscriber_count: number;
  active_offer_count: number;
  upcoming_event_count: number;
  total_redemption_count: number;
  onboarding_complete: boolean;
  profile_complete: boolean;
  post_count: number;
  invite_count: number;
  has_rewards: boolean;
  subscription_status: 'active' | 'cancelled' | 'expired' | 'trial' | null;
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const result = await apiClient.get<DashboardSummary>('/businesses/me/dashboard-summary');
  if (!result.success) throw new Error(result.error ?? 'Failed to load dashboard summary');
  return result.data!;
}

export async function fetchMyBusinessId(): Promise<string | null> {
  const result = await apiClient.get<Record<string, unknown>>('/businesses/me');
  if (!result.success || !result.data) return null;
  return (result.data as { id?: string }).id ?? null;
}
