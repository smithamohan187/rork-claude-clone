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
  max_redemptions?: number | null;
  total_redemptions?: number;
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

// ---- Writing offers (business owners; web version of api/services/offersService.ts) ----

export type OfferType = "promotion" | "discount" | "flash_sale";

export interface OfferFields {
  title: string;
  description?: string | null;
  image_url?: string | null;
  offer_type?: OfferType;
  discount_type?: "percent" | null;
  discount_value?: number | null;
  original_price?: number | null;
  terms?: string | null;
  max_redemptions?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  status?: "active" | "disabled";
  tags?: string[];
  is_hot?: boolean;
  promo_code?: string | null;
}

export async function createOffer(payload: OfferFields): Promise<{ id: string; title: string }> {
  const result = await apiClient.post<{ offer: { id: string; title: string } }>("/offers", payload);
  if (!result.success || !result.data?.offer) throw new Error(result.error ?? "Failed to create offer");
  return result.data.offer;
}

export async function updateOffer(id: string, payload: Partial<OfferFields>): Promise<void> {
  const result = await apiClient.put(`/offers/${encodeURIComponent(id)}`, payload);
  if (!result.success) throw new Error(result.error ?? "Failed to update offer");
}

export async function toggleOfferStatus(id: string, status: "active" | "disabled"): Promise<void> {
  const result = await apiClient.patch(`/offers/${encodeURIComponent(id)}/status`, { status });
  if (!result.success) throw new Error(result.error ?? "Failed to update offer status");
}

export async function deleteOffer(id: string): Promise<void> {
  const result = await apiClient.delete(`/offers/${encodeURIComponent(id)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to delete offer");
}

// ---- The owner's own offer list (GET /offers/my) ----

export interface MyOffer {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  offer_type: OfferType | null;
  discount_value: number | null;
  is_hot: boolean;
  effective_status: "active" | "disabled" | "expired";
  starts_at: string | null;
  expires_at: string | null;
  total_redemptions: number;
  max_redemptions: number | null;
  like_count: number;
  comment_count: number;
}

export async function fetchMyOffers(filter: "active" | "expired" | "disabled"): Promise<MyOffer[]> {
  const result = await apiClient.get<{ offers: Array<Partial<MyOffer> & { discount_value?: number | string | null }> }>(`/offers/my?status=${filter}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load offers");
  return (result.data.offers ?? []).map((o) => ({
    id: o.id as string,
    title: o.title ?? "",
    description: o.description ?? null,
    image_url: resolveMediaUrl(o.image_url ?? null),
    offer_type: o.offer_type ?? null,
    discount_value: toNumberOrNull(o.discount_value ?? null),
    is_hot: o.is_hot ?? false,
    effective_status: o.effective_status ?? "active",
    starts_at: o.starts_at ?? null,
    expires_at: o.expires_at ?? null,
    total_redemptions: Number(o.total_redemptions ?? 0),
    max_redemptions: o.max_redemptions ?? null,
    like_count: o.like_count ?? 0,
    comment_count: o.comment_count ?? 0,
  }));
}
