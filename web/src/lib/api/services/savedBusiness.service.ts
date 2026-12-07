import { apiClient, apiRequest, resolveMediaUrl } from "../client";

// Is this business in the signed-in profile's bookmarks?
export async function getSavedStatus(businessId: string): Promise<boolean> {
  const result = await apiClient.get<{ isSaved: boolean }>("/saved-businesses/status", {
    query: { business_id: businessId },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to check bookmark");
  return result.data.isSaved;
}

// Adds the business to the bookmarks.
export async function saveBusiness(businessId: string): Promise<void> {
  const result = await apiClient.post("/saved-businesses", { business_id: businessId });
  if (!result.success) throw new Error(result.error ?? "Save failed");
}

// Removes the business from the bookmarks (this endpoint wants the id in the request body).
export async function unsaveBusiness(businessId: string): Promise<void> {
  const result = await apiRequest("DELETE", "/saved-businesses", { business_id: businessId });
  if (!result.success) throw new Error(result.error ?? "Unsave failed");
}

// One favourite business in the Bookmarks list (GET /saved-businesses/my-businesses).
export interface SavedBusinessItem {
  id: string;
  name: string;
  city: string | null;
  logo_url: string | null;
  category_name: string | null;
  subscriber_count: number;
  avg_rating: number | null;
  saved_at: string;
}

// Every business the signed-in profile has bookmarked, newest first. The database sends counts and
// ratings as text, so they are turned into numbers here.
export async function fetchSavedBusinesses(): Promise<SavedBusinessItem[]> {
  const result = await apiClient.get<SavedBusinessItem[]>("/saved-businesses/my-businesses");
  if (!result.success) throw new Error(result.error ?? "Could not load your favourites");
  return (result.data ?? []).map((b) => ({
    ...b,
    logo_url: resolveMediaUrl(b.logo_url),
    subscriber_count: Number(b.subscriber_count) || 0,
    avg_rating: b.avg_rating == null ? null : Number(b.avg_rating),
  }));
}
