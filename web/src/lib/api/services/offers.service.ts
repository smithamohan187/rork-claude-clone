import { apiClient, resolveMediaUrl } from "../client";

// One offer as GET /offers/:id sends it (same fields the mobile app uses).
export interface OfferDetail {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  image_url: string | null; // already an absolute address
  offer_type: "promotion" | "discount" | "flash_sale" | null;
  discount_type: "percent" | "flat" | "bogo" | "freebie" | null;
  discount_value: number | null;
  original_price: number | null;
  terms: string | null;
  tags: string[];
  is_hot: boolean;
  promo_code: string | null;
  effective_status: "active" | "disabled" | "expired";
  starts_at: string | null;
  expires_at: string | null;
  like_count: number;
  liked_by_me: boolean;
  comment_count: number;
  is_owner: boolean;
  is_saved: boolean;
}

// The backend sends money as text ("25.00"), so the raw shape is looser.
type RawOffer = Omit<OfferDetail, "discount_value" | "original_price" | "tags"> & {
  discount_value: number | string | null;
  original_price: number | string | null;
  tags: string[] | null;
};

// Turns a number that may arrive as text into a real number (or null).
function toNumberOrNull(value: number | string | null): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

// Loads one offer with its like / comment counts and the viewer's like and save state.
export async function fetchOfferById(id: string): Promise<OfferDetail> {
  const result = await apiClient.get<{ offer: RawOffer }>(`/offers/${encodeURIComponent(id)}`);
  if (!result.success || !result.data?.offer) throw new Error(result.error ?? "Failed to load offer");
  const o = result.data.offer;
  return {
    ...o,
    discount_value: toNumberOrNull(o.discount_value),
    original_price: toNumberOrNull(o.original_price),
    tags: o.tags ?? [],
    image_url: resolveMediaUrl(o.image_url),
    like_count: o.like_count ?? 0,
    liked_by_me: o.liked_by_me ?? false,
    comment_count: o.comment_count ?? 0,
    is_owner: o.is_owner ?? false,
    is_saved: o.is_saved ?? false,
  };
}
