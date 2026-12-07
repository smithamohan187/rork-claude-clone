import { apiClient } from "../client";

// One step of the platform-wide tier ladder (Bronze to Diamond).
export interface GlobalTierInfo {
  id: string;
  tier_name: string;
  min_points: number;
  badge_icon: string | null;
  sort_order: number;
}

// Where the signed-in profile stands on the ladder.
export interface GlobalRewardTierStatus {
  netBalance: number;
  tier: GlobalTierInfo | null;
  nextTier: GlobalTierInfo | null;
  pointsToNextTier: number | null;
  progressPercent: number;
  tiers: GlobalTierInfo[];
}

// Current tier, next tier, progress and the whole ladder (GET /rewards/tier).
export async function fetchGlobalTier(): Promise<GlobalRewardTierStatus> {
  const result = await apiClient.get<GlobalRewardTierStatus>("/rewards/tier");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your reward tier");
  return { ...result.data, tiers: result.data.tiers ?? [] };
}
