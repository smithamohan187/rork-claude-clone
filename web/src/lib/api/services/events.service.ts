import { apiClient, resolveMediaUrl } from "../client";

export type EventCategory = "food" | "fitness" | "music" | "art" | "community" | "wellness" | "market" | "nightlife";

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
  category?: EventCategory | null;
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

// ---- Writing events (business owners; web version of api/services/eventsService.ts) ----

export type EventType = "In Person" | "Online" | "Hybrid";

export interface EventFields {
  title: string;
  description?: string | null;
  location?: string | null;
  starts_at: string;
  ends_at?: string | null;
  image_url?: string | null;
  event_type?: EventType;
  category?: EventCategory;
  is_free?: boolean;
  price?: string | null;
  tags?: string[];
  is_hot?: boolean;
}

export async function createEvent(payload: EventFields): Promise<{ id: string; title: string }> {
  const result = await apiClient.post<{ event: { id: string; title: string } }>("/events", payload);
  if (!result.success || !result.data?.event) throw new Error(result.error ?? "Failed to create event");
  return result.data.event;
}

export async function updateEvent(id: string, payload: Partial<EventFields>): Promise<void> {
  const result = await apiClient.patch(`/events/${encodeURIComponent(id)}`, payload);
  if (!result.success) throw new Error(result.error ?? "Failed to update event");
}

export async function cancelEvent(id: string): Promise<void> {
  const result = await apiClient.patch(`/events/${encodeURIComponent(id)}/cancel`, {});
  if (!result.success) throw new Error(result.error ?? "Failed to cancel event");
}

export async function deleteEvent(id: string): Promise<void> {
  const result = await apiClient.delete(`/events/${encodeURIComponent(id)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to delete event");
}

// ---- The owner's own event list (GET /events) ----

export interface MyEvent {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  event_type: EventType | null;
  is_free: boolean;
  price: string | null;
  is_hot: boolean;
  effective_status: "upcoming" | "past" | "cancelled";
  like_count: number;
  comment_count: number;
}

export async function fetchMyEvents(filter: "upcoming" | "past" | "cancelled"): Promise<MyEvent[]> {
  const result = await apiClient.get<{ events: Partial<MyEvent>[] }>(`/events?filter=${filter}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load events");
  return (result.data.events ?? []).map((e) => ({
    id: e.id as string,
    title: e.title ?? "",
    description: e.description ?? null,
    image_url: resolveMediaUrl(e.image_url ?? null),
    location: e.location ?? null,
    starts_at: e.starts_at as string,
    ends_at: e.ends_at ?? null,
    event_type: e.event_type ?? null,
    is_free: e.is_free ?? false,
    price: e.price ?? null,
    is_hot: e.is_hot ?? false,
    effective_status: e.effective_status ?? "upcoming",
    like_count: e.like_count ?? 0,
    comment_count: e.comment_count ?? 0,
  }));
}
