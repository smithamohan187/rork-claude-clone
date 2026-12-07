import { apiClient, resolveMediaUrl } from "../client";

// Saves or un-saves an event for the signed-in profile; answers with the new state.
export async function toggleSaveEvent(eventId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-events/toggle", { event_id: eventId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this event");
  return result.data.saved;
}

// One saved event in the Bookmarks list (GET /saved-events/my-events).
export interface SavedEventItem {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string;
  event_type: "In Person" | "Online" | "Hybrid" | null;
  business_name: string;
  business_logo: string | null;
  saved_at: string;
}

// Every event the signed-in profile has bookmarked, newest first (past ones included, cancelled ones left out by the server).
export async function fetchSavedEvents(): Promise<SavedEventItem[]> {
  const result = await apiClient.get<SavedEventItem[]>("/saved-events/my-events");
  if (!result.success) throw new Error(result.error ?? "Could not load your saved events");
  return (result.data ?? []).map((e) => ({ ...e, image_url: resolveMediaUrl(e.image_url), business_logo: resolveMediaUrl(e.business_logo) }));
}
