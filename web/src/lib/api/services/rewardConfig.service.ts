import { apiClient } from "../client";

// The business's point-earning rates and prize catalog (web version of api/services/rewardConfigService.ts).
export type PrizeType = "discount" | "free_item" | "perk";

export interface RewardConfig {
  welcome_bonus_points: number;
  referral_bonus_points: number;
  share_points: number;
}

export interface Prize {
  id: string;
  name: string;
  description: string | null;
  type: PrizeType;
  points_required: number;
  quantity_available: number | null;
}

export interface RewardConfigFull {
  config: RewardConfig | null;
  rewards: Prize[];
}

export async function fetchRewardConfig(businessId: string): Promise<RewardConfigFull> {
  const result = await apiClient.get<RewardConfigFull>(`/reward-config/${encodeURIComponent(businessId)}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load reward configuration");
  return { config: result.data.config ?? null, rewards: result.data.rewards ?? [] };
}

export async function saveRewardConfig(businessId: string, payload: RewardConfig): Promise<void> {
  const result = await apiClient.put(`/reward-config/${encodeURIComponent(businessId)}`, payload);
  if (!result.success) throw new Error(result.error ?? "Failed to save reward configuration");
}

export interface PrizeFields {
  name: string;
  description: string | null;
  type: PrizeType;
  points_required: number;
  quantity_available: number | null;
}

export async function createPrize(payload: PrizeFields): Promise<void> {
  const result = await apiClient.post("/rewards-catalog", payload);
  if (!result.success) throw new Error(result.error ?? "Failed to add prize");
}

export async function updatePrize(id: string, payload: PrizeFields): Promise<void> {
  const result = await apiClient.put(`/rewards-catalog/${encodeURIComponent(id)}`, payload);
  if (!result.success) throw new Error(result.error ?? "Failed to update prize");
}

// Soft delete on the server: members no longer see it, past redemptions are kept.
export async function deletePrize(id: string): Promise<void> {
  const result = await apiClient.delete(`/rewards-catalog/${encodeURIComponent(id)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to delete prize");
}
