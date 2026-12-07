import { apiClient, resolveMediaUrl } from "../client";

// Saves or un-saves an offer for the signed-in profile; answers with the new state.
export async function toggleSaveOffer(offerId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-offers/toggle", { offer_id: offerId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this offer");
  return result.data.saved;
}

// One saved offer in the Bookmarks list (GET /saved-offers/my-offers).
export interface SavedOfferItem {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  expires_at: string | null;
  status: string;
  business_name: string;
  business_logo: string | null;
  saved_at: string;
}

// Every offer the signed-in profile has bookmarked, newest first (expired ones included).
export async function fetchSavedOffers(): Promise<SavedOfferItem[]> {
  const result = await apiClient.get<SavedOfferItem[]>("/saved-offers/my-offers");
  if (!result.success) throw new Error(result.error ?? "Could not load your saved offers");
  return (result.data ?? []).map((o) => ({ ...o, image_url: resolveMediaUrl(o.image_url), business_logo: resolveMediaUrl(o.business_logo) }));
}
