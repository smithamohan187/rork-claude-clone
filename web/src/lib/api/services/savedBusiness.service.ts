import { apiClient, apiRequest } from "../client";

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
