import { apiClient } from "../client";

// Saves or un-saves a post for the signed-in profile; answers with the new state.
export async function toggleSavePost(postId: string): Promise<boolean> {
  const result = await apiClient.post<{ saved: boolean }>("/saved-posts/toggle", { post_id: postId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save this post");
  return result.data.saved;
}
