import { apiClient, resolveMediaUrl } from "../client";

// The three kinds of reward. The database calls "voucher" a "perk"; it is mapped like in the app.
export type RewardType = "discount" | "free_item" | "voucher";
export type CouponStatus = "active" | "expired" | "used";

// One reward a customer can redeem at a business (GET /businesses/:id/rewards).
export interface RedeemableReward {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  type: RewardType;
  pointsRequired: number;
  quantityAvailable: number | null;
  affordable: boolean;
}

// What the server returns right after a successful redeem.
export interface RedeemResult {
  couponId: string;
  couponCode: string;
  expiresAt: number;
  businessId: string;
  businessName: string;
  rewardName: string;
  rewardDescription: string;
  rewardType: RewardType;
  pointsRequired: number;
}

// One coupon of the signed-in profile (GET /coupons/mine and GET /coupons/:id). Times are milliseconds.
export interface Coupon {
  id: string;
  businessId: string;
  businessName: string;
  businessLogoUrl: string | null;
  rewardId: string | null;
  rewardTitle: string;
  rewardDescription: string;
  rewardType: RewardType;
  couponCode: string;
  pointsDeducted: number;
  createdAt: number;
  expiresAt: number;
  status: CouponStatus;
  usedAt: number | null;
}

// "perk" in the database is a "voucher" on screen.
function toRewardType(type: string): RewardType {
  return type === "perk" ? "voucher" : (type as RewardType);
}

// Cleans one coupon from the server: reward type name and the logo address.
function toCoupon(raw: Coupon): Coupon {
  return {
    ...raw,
    rewardType: toRewardType(raw.rewardType),
    businessLogoUrl: resolveMediaUrl(raw.businessLogoUrl),
  };
}

// Rewards a business offers, each marked affordable or not for this profile.
export async function fetchRedeemableRewards(businessId: string): Promise<RedeemableReward[]> {
  const result = await apiClient.get<{ rewards: RedeemableReward[] }>(`/businesses/${businessId}/rewards`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load the rewards");
  return (result.data.rewards ?? []).map((r) => ({ ...r, type: toRewardType(r.type) }));
}

// Spends the points and makes a 30-minute coupon. Fails with "Insufficient points" when the balance is too low.
export async function redeemReward(businessId: string, rewardId: string): Promise<RedeemResult> {
  const result = await apiClient.post<RedeemResult>(`/businesses/${businessId}/rewards/${rewardId}/redeem`, {});
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not redeem this reward");
  return { ...result.data, rewardType: toRewardType(result.data.rewardType) };
}

// All coupons of the signed-in profile, newest first.
export async function fetchMyCoupons(): Promise<Coupon[]> {
  const result = await apiClient.get<{ coupons: Coupon[] }>("/coupons/mine");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your coupons");
  return (result.data.coupons ?? []).map(toCoupon);
}

// One coupon of the signed-in profile. A wrong or foreign id fails with "Coupon not found".
export async function fetchCoupon(id: string): Promise<Coupon> {
  const result = await apiClient.get<{ coupon: Coupon }>(`/coupons/${encodeURIComponent(id)}`);
  if (!result.success || !result.data?.coupon) throw new Error(result.error ?? "Coupon not found");
  return toCoupon(result.data.coupon);
}

// Asks the server to mark a coupon expired when its 30 minutes are over. Points are never refunded.
export async function checkCouponExpiry(id: string): Promise<void> {
  const result = await apiClient.post(`/coupons/${encodeURIComponent(id)}/expire-check`, {});
  if (!result.success) throw new Error(result.error ?? "Could not check the coupon");
}

// ---- Business side: redeeming a customer's coupon (web version of scanCoupon in api/services/rewardsService.ts) ----

export type ScanResult =
  | { ok: true; coupon: { id: string; customerName: string; rewardTitle: string; pointsDeducted: number; usedAt: number } }
  | { ok: false; error: "not_found"; message: string }
  | { ok: false; error: "already_used"; message: string; usedAt: number }
  | { ok: false; error: "expired"; message: string; expiredAt: number }
  | { ok: false; error: "wrong_business"; message: string };

// Checks a coupon code and, if it is valid, marks it as used straight away (the server does both in one step).
export async function scanCoupon(code: string): Promise<ScanResult> {
  const result = await apiClient.post<ScanResult>("/coupons/scan", { code });
  if (!result.success || !result.data || typeof (result.data as { ok?: unknown }).ok !== "boolean") {
    throw new Error(result.error ?? "Could not check this coupon. Please try again.");
  }
  return result.data;
}
