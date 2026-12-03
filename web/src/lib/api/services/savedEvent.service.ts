import { apiClient } from "../client";

// Saves or un-saves an event for the signed-in profile; answers with the new state.
export async function toggleSaveEvent(eventId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-events/toggle", { event_id: eventId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this event");
  return result.data.saved;
}
