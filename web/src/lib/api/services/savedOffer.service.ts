import { apiClient } from "../client";

// Saves or un-saves an offer for the signed-in profile; answers with the new state.
export async function toggleSaveOffer(offerId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-offers/toggle", { offer_id: offerId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this offer");
  return result.data.saved;
}
