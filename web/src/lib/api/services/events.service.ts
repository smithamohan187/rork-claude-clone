import { apiClient, resolveMediaUrl } from "../client";

// One event as GET /events/:id sends it (same fields the mobile app uses).
export interface EventDetail {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  image_url: string | null; // already an absolute address
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  event_type: "In Person" | "Online" | "Hybrid" | null;
  is_free: boolean;
  price: string | null;
  tags: string[];
  is_hot: boolean;
  effective_status: "upcoming" | "past" | "cancelled";
  like_count: number;
  liked_by_me: boolean;
  comment_count: number;
  is_owner: boolean;
  is_saved: boolean;
}

type RawEvent = Omit<EventDetail, "tags"> & { tags: string[] | null };

// Loads one event with its like / comment counts and the viewer's like and save state.
export async function fetchEventById(id: string): Promise<EventDetail> {
  const result = await apiClient.get<{ event: RawEvent }>(`/events/${encodeURIComponent(id)}`);
  if (!result.success || !result.data?.event) throw new Error(result.error ?? "Failed to load event");
  const e = result.data.event;
  return {
    ...e,
    tags: e.tags ?? [],
    image_url: resolveMediaUrl(e.image_url),
    is_free: e.is_free ?? false,
    is_hot: e.is_hot ?? false,
    like_count: e.like_count ?? 0,
    liked_by_me: e.liked_by_me ?? false,
    comment_count: e.comment_count ?? 0,
    is_owner: e.is_owner ?? false,
    is_saved: e.is_saved ?? false,
  };
}
