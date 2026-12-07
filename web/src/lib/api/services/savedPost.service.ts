import { apiClient, resolveMediaUrl } from "../client";

// Saves or un-saves a post for the signed-in profile; answers with the new state.
export async function toggleSavePost(postId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-posts/toggle", { post_id: postId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this post");
  return result.data.saved;
}

// One saved post in the Bookmarks list (GET /saved-posts/my-posts).
export interface SavedPostItem {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  business_name: string;
  business_logo: string | null;
  saved_at: string;
}

// Every post the signed-in profile has bookmarked, newest first.
export async function fetchSavedPosts(): Promise<SavedPostItem[]> {
  const result = await apiClient.get<SavedPostItem[]>("/saved-posts/my-posts");
  if (!result.success) throw new Error(result.error ?? "Could not load your saved posts");
  return (result.data ?? []).map((p) => ({ ...p, image_url: resolveMediaUrl(p.image_url), business_logo: resolveMediaUrl(p.business_logo) }));
}
