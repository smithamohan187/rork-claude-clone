import { apiClient, resolveMediaUrl } from "../client";

// An offer of a business (GET /offers/business/:id).
export interface Offer {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  discount_type: "percent" | "flat" | "bogo" | "freebie" | null;
  discount_value: number | null;
  effective_status: "active" | "disabled" | "expired";
  expires_at: string | null;
}

// An event of a business (GET /events/business/:id).
export interface BusinessEvent {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  is_free: boolean;
  price: string | null;
  effective_status: "upcoming" | "past" | "cancelled";
}

// A post of a business (GET /posts/business/:id).
export interface BusinessPost {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
}

// Loads the offers of a business (every status; the page filters them).
export async function fetchBusinessOffers(businessId: string): Promise<Offer[]> {
  const result = await apiClient.get<{ offers: (Omit<Offer, "discount_value"> & { discount_value: number | string | null })[] }>(
    `/offers/business/${encodeURIComponent(businessId)}`,
  );
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load offers");
  return (result.data.offers ?? []).map((o) => ({
    ...o,
    discount_value: o.discount_value == null ? null : Number(o.discount_value),
    image_url: resolveMediaUrl(o.image_url),
  }));
}

// Loads the events of a business (every status; the page filters them).
export async function fetchBusinessEvents(businessId: string): Promise<BusinessEvent[]> {
  const result = await apiClient.get<{ events: BusinessEvent[] }>(`/events/business/${encodeURIComponent(businessId)}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load events");
  return (result.data.events ?? []).map((e) => ({ ...e, image_url: resolveMediaUrl(e.image_url) }));
}

// Loads the active posts of a business.
export async function fetchBusinessPosts(businessId: string): Promise<BusinessPost[]> {
  const result = await apiClient.get<{ posts: BusinessPost[] }>(`/posts/business/${encodeURIComponent(businessId)}`, {
    query: { status: "active" },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load posts");
  return (result.data.posts ?? []).map((p) => ({ ...p, image_url: resolveMediaUrl(p.image_url) }));
}
