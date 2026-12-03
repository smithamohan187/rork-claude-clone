import { apiClient, resolveMediaUrl } from "../client";

// What can be liked. Comments can be liked too.
export type LikeContentType = "offer" | "event" | "post" | "comment";

export interface ToggleLikeResult {
  liked: boolean;
  like_count: number;
}

// One person who liked something.
export interface Liker {
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
}

// Likes or unlikes (the backend flips the state and sends back the new count).
export async function toggleLike(contentType: LikeContentType, contentId: string): Promise<ToggleLikeResult> {
  const result = await apiClient.post<ToggleLikeResult>("/likes/toggle", {
    content_type: contentType,
    content_id: contentId,
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not update your like");
  return result.data;
}

// Loads one page of the people who liked something.
export async function fetchLikers(contentType: LikeContentType, contentId: string, limit = 20, offset = 0): Promise<Liker[]> {
  const result = await apiClient.get<Liker[]>(`/likes/${contentType}/${encodeURIComponent(contentId)}/likers`, {
    query: { limit, offset },
  });
  if (!result.success) throw new Error(result.error ?? "Could not load the list of likes");
  return (result.data ?? []).map((p) => ({ ...p, avatar_url: resolveMediaUrl(p.avatar_url) }));
}
