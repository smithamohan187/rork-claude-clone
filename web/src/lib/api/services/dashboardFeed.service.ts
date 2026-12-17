import { apiClient, resolveMediaUrl } from "../client";

export type ActivityType = "redemption" | "subscriber" | "like" | "comment" | "referral";

// One line of "Recent Activity" on the business dashboard.
export interface RecentActivityItem {
  type: ActivityType;
  actorName: string | null;
  actorAvatar: string | null;
  message: string;
  timestamp: string;
  referenceId: string;
}

// One redeemed reward.
export interface RecentRedemption {
  referenceId: string;
  customerName: string | null;
  customerAvatar: string | null;
  rewardName: string;
  pointsCost: number | null;
  redeemedAt: string;
}

export const FEED_PAGE_SIZE = 20;

// A page of recent activity (subscribers, redemptions, likes, comments, referrals), newest first.
export async function fetchRecentActivity(offset: number): Promise<RecentActivityItem[]> {
  const result = await apiClient.get<RecentActivityItem[]>("/dashboard/feed/recent-activity", {
    query: { limit: FEED_PAGE_SIZE, offset },
  });
  if (!result.success) throw new Error(result.error ?? "Could not load recent activity");
  return (result.data ?? []).map((item) => ({ ...item, actorAvatar: resolveMediaUrl(item.actorAvatar) }));
}

// A page of redemptions, newest first.
export async function fetchRecentRedemptions(offset: number): Promise<RecentRedemption[]> {
  const result = await apiClient.get<RecentRedemption[]>("/dashboard/feed/redemptions", {
    query: { limit: FEED_PAGE_SIZE, offset },
  });
  if (!result.success) throw new Error(result.error ?? "Could not load redemptions");
  return (result.data ?? []).map((item) => ({
    ...item,
    pointsCost: item.pointsCost == null ? null : Number(item.pointsCost),
    customerAvatar: resolveMediaUrl(item.customerAvatar),
  }));
}
