import { apiClient } from "../client";

// What can be shared from the website (the app also has "broadcast", which the website has no page for).
export type ShareContentType = "offer" | "event" | "post";

// Where it was shared to (kept in the share counts, like the app).
export type ShareChannel = "facebook" | "twitter" | "instagram" | "whatsapp" | "email" | "native";

export interface ShareLink {
  recipient_contact: string | null;
  referral_code: string;
  url: string;
}

// Makes a tracked link for sharing. With no `recipients` it makes one link for social media; with
// recipients it makes one link per person (so each can be followed back to the sharer).
export async function createShareLinks(payload: {
  content_type: ShareContentType;
  content_id: string;
  business_id: string;
  recipients?: { contact: string | null }[];
}): Promise<ShareLink[]> {
  const result = await apiClient.post<{ recipients: ShareLink[] }>("/feed/share/share-recipients", payload);
  if (!result.success || !result.data?.recipients?.length) throw new Error(result.error ?? "Could not create your share link");
  return result.data.recipients;
}

// Counts a share for the business's numbers. Never shows an error: sharing works even if this fails.
export function logShare(contentType: ShareContentType, contentId: string, channel: ShareChannel): void {
  void apiClient.post("/shares", { content_type: contentType, content_id: contentId, channel });
}
