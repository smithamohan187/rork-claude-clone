import { apiClient, resolveMediaUrl } from "../client";

// One opening-hours row of a business (0 = Sunday ... 6 = Saturday).
export interface BusinessHour {
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

// What GET /businesses/:id sends back (same fields the mobile app uses).
export interface BusinessProfile {
  id: string;
  profile_id: string;
  owner_user_id: string;
  name: string;
  description: string | null;
  business_type: "goodwill" | "incentivised";
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  logo_url: string | null; // already an absolute address (see fetchBusinessProfile)
  cover_url: string | null; // already an absolute address
  category_name: string | null;
  subscriber_count: number;
  avg_rating: number;
  rating_count: number;
  active_offer_count: number;
  welcome_bonus_points: number;
  updated_at: string;
  hours: BusinessHour[];
}

// The backend sends counts and ratings as text ("25", "4.0"), so the raw shape is looser.
type RawBusinessProfile = Omit<
  BusinessProfile,
  "subscriber_count" | "avg_rating" | "rating_count" | "active_offer_count" | "welcome_bonus_points"
> & {
  subscriber_count: number | string;
  avg_rating: number | string | null;
  rating_count: number | string;
  active_offer_count: number | string;
  welcome_bonus_points: number | string | null;
};

// Loads one business. The backend answers with no business at all when the business is not
// visible to this visitor yet (it has not finished setting up), so that case gives back null.
export async function fetchBusinessProfile(id: string): Promise<BusinessProfile | null> {
  const result = await apiClient.get<{ business: RawBusinessProfile | null }>(
    `/businesses/${encodeURIComponent(id)}`,
  );
  if (!result.success) {
    if (/not found/i.test(result.error ?? "")) return null;
    throw new Error(result.error ?? "Failed to load business");
  }
  const biz = result.data?.business;
  if (!biz) return null;
  return {
    ...biz,
    logo_url: resolveMediaUrl(biz.logo_url),
    cover_url: resolveMediaUrl(biz.cover_url),
    subscriber_count: Number(biz.subscriber_count) || 0,
    avg_rating: Number(biz.avg_rating) || 0,
    rating_count: Number(biz.rating_count) || 0,
    active_offer_count: Number(biz.active_offer_count) || 0,
    welcome_bonus_points: Number(biz.welcome_bonus_points) || 0,
    hours: biz.hours ?? [],
  };
}

// ── Rewards ("Ways to earn" and the rewards catalog) ─────────────────────────
export interface RewardConfig {
  welcome_bonus_points: number;
  referral_bonus_points: number;
  share_points: number;
}

export interface RewardItem {
  id: string;
  name: string;
  description: string | null;
  points_required: number;
}

export interface RewardConfigFull {
  config: RewardConfig | null;
  rewards: RewardItem[];
}

// Loads how customers earn points at this business and which rewards they can unlock.
export async function fetchRewardConfig(businessId: string): Promise<RewardConfigFull> {
  const result = await apiClient.get<RewardConfigFull>(`/reward-config/${encodeURIComponent(businessId)}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load rewards");
  const config = result.data.config;
  return {
    config: config
      ? {
          welcome_bonus_points: Number(config.welcome_bonus_points) || 0,
          referral_bonus_points: Number(config.referral_bonus_points) || 0,
          share_points: Number(config.share_points) || 0,
        }
      : null,
    rewards: (result.data.rewards ?? []).map((r) => ({ ...r, points_required: Number(r.points_required) || 0 })),
  };
}

// ── Reviews ──────────────────────────────────────────────────────────────────
export interface ReviewItem {
  id: string;
  rating: number;
  review_text: string | null;
  updated_at: string;
  display_name: string;
  avatar_url: string | null;
}

export interface BreakdownItem {
  rating: number;
  count: number;
  percentage: number;
}

// Loads the latest reviews.
export async function fetchReviews(businessId: string, limit = 20): Promise<ReviewItem[]> {
  const result = await apiClient.get<{ reviews: ReviewItem[] }>("/reviews/list", {
    query: { business_id: businessId, limit, offset: 0 },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load reviews");
  return result.data.reviews.map((r) => ({ ...r, avatar_url: resolveMediaUrl(r.avatar_url) }));
}

// Loads how many 1 to 5 star ratings there are.
export async function fetchRatingBreakdown(businessId: string): Promise<BreakdownItem[]> {
  const result = await apiClient.get<{ breakdown: BreakdownItem[] }>("/reviews/breakdown", {
    query: { business_id: businessId },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load ratings");
  return result.data.breakdown;
}
