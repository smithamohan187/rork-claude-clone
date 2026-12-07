import { apiClient, resolveMediaUrl } from "../client";

// One business and the points the signed-in profile has with it.
export interface PointsBreakdownItem {
  businessId: string;
  businessName: string;
  logoUrl: string | null;
  points: number;
}

export interface PointsSummary {
  total: number;
  breakdown: PointsBreakdownItem[];
}

// One line of the points history (an earn, a redeem, a refund ...).
export type PointsHistoryType =
  | "earn_welcome"
  | "earn_referral"
  | "earn_visit"
  | "earn_purchase"
  | "earn_event"
  | "redeem_reward"
  | "expire"
  | "adjust"
  | "redemption_refund";

export interface PointsHistoryItem {
  id: string;
  type: PointsHistoryType;
  title: string;
  description: string;
  points: number;
  businessId: string;
  businessName: string;
  businessLogoUrl: string | null;
  timestamp: string;
}

// Total points and the points per business (GET /points/summary).
export async function fetchPointsSummary(): Promise<PointsSummary> {
  const result = await apiClient.get<PointsSummary>("/points/summary");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your points");
  return {
    total: Number(result.data.total) || 0,
    breakdown: (result.data.breakdown ?? []).map((item) => ({ ...item, logoUrl: resolveMediaUrl(item.logoUrl) })),
  };
}

// Latest points activity, newest first (GET /points/history).
export async function fetchPointsHistory(limit = 20, offset = 0): Promise<PointsHistoryItem[]> {
  const result = await apiClient.get<PointsHistoryItem[]>("/points/history", { query: { limit, offset } });
  if (!result.success) throw new Error(result.error ?? "Could not load your activity");
  return (result.data ?? []).map((item) => ({ ...item, businessLogoUrl: resolveMediaUrl(item.businessLogoUrl) }));
}
