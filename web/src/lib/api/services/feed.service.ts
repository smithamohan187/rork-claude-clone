import { apiClient, resolveMediaUrl } from "../client";

// One offer, event or post in the home feed (GET /feed, same fields as the app's FeedApiItem).
export interface FeedItem {
  item_type: "offer" | "event" | "post";
  item_id: string;
  business_id: string;
  business_name: string;
  business_logo: string | null;
  title: string;
  content: string | null;
  image_url: string | null;
  video_url: string | null;
  created_at: string;
  // Offer: when it expires. Event: when it starts. Post: nothing.
  relevant_date: string | null;
  end_date: string | null;
  tags: string[];
  is_free: boolean;
  price: string | null;
  is_hot: boolean;
  offer_type: string | null;
  original_price: number | null;
  promo_code: string | null;
  discount_value: number | null;
  is_saved: boolean;
  like_count: number;
  liked_by_me: boolean;
  is_owner: boolean;
  comment_count: number;
}

// A business suggested when the person has nothing in their feed yet.
export interface RecommendedBusiness {
  id: string;
  name: string;
  logo_url: string | null;
  cover_url: string | null;
  description: string | null;
  category: string | null;
  subscriber_count: number;
  avg_rating: number | null;
}

export type FeedMode = "feed" | "category_recommendations" | "location_recommendations" | "top_rated";

export interface FeedPage {
  mode: FeedMode;
  items: FeedItem[];
  recommendations: RecommendedBusiness[];
  // How many raw items the server sent (used to decide if there may be a next page).
  received: number;
}

// How many items one request asks for (same as the app).
export const FEED_PAGE_SIZE = 30;

// Loads one page of the home feed. When the person follows nobody the backend sends suggested
// businesses instead (mode is then not "feed").
export async function fetchFeed(params: { category?: string; offset?: number }): Promise<FeedPage> {
  const result = await apiClient.get<{ mode: FeedMode; items: unknown[] }>("/feed", {
    query: { category: params.category, limit: FEED_PAGE_SIZE, offset: params.offset ?? 0 },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load feed");
  const { mode, items } = result.data;

  if (mode === "feed") {
    const rows = items as Partial<FeedItem>[];
    return {
      mode,
      received: rows.length,
      recommendations: [],
      items: rows.map((r) => ({
        ...(r as FeedItem),
        business_logo: resolveMediaUrl(r.business_logo),
        image_url: resolveMediaUrl(r.image_url),
        video_url: r.video_url ?? null,
        tags: r.tags ?? [],
        is_free: r.is_free ?? false,
        is_hot: r.is_hot ?? false,
        is_saved: r.is_saved ?? false,
        like_count: r.like_count ?? 0,
        liked_by_me: r.liked_by_me ?? false,
        is_owner: r.is_owner ?? false,
        comment_count: r.comment_count ?? 0,
      })),
    };
  }

  const recs = items as RecommendedBusiness[];
  return {
    mode,
    received: recs.length,
    items: [],
    recommendations: recs.map((b) => ({
      ...b,
      logo_url: resolveMediaUrl(b.logo_url),
      cover_url: resolveMediaUrl(b.cover_url),
      avg_rating: b.avg_rating ?? null,
    })),
  };
}
