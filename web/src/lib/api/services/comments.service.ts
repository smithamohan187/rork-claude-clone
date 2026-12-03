import { apiClient, resolveMediaUrl } from "../client";

export type CommentContentType = "offer" | "event" | "post";

// One comment (or reply) as the backend sends it.
export interface Comment {
  id: string;
  content_type: CommentContentType;
  content_id: string;
  profile_id: string | null;
  parent_comment_id: string | null;
  body: string;
  is_deleted: boolean;
  created_at: string;
  display_name: string | null;
  avatar_url: string | null;
  replies?: Comment[];
  reply_count?: number;
  like_count?: number;
  liked_by_me?: boolean;
}

// Makes picture addresses absolute, also on the replies inside a comment.
function resolveComment(c: Comment): Comment {
  return { ...c, avatar_url: resolveMediaUrl(c.avatar_url), replies: c.replies?.map(resolveComment) };
}

// Loads one page of top-level comments (each comes with its first replies).
export async function fetchComments(contentType: CommentContentType, contentId: string, limit: number, offset: number): Promise<Comment[]> {
  const result = await apiClient.get<{ comments: Comment[] }>(`/comments/${contentType}/${encodeURIComponent(contentId)}`, {
    query: { limit, offset },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load comments");
  return (result.data.comments ?? []).map(resolveComment);
}

// Loads more replies of one comment.
export async function fetchReplies(commentId: string, limit: number, offset: number): Promise<Comment[]> {
  const result = await apiClient.get<{ replies: Comment[] }>(`/comments/${encodeURIComponent(commentId)}/replies`, {
    query: { limit, offset },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load replies");
  return (result.data.replies ?? []).map(resolveComment);
}

// Adds a comment, or a reply when a parent comment id is given.
export async function addComment(
  contentType: CommentContentType,
  contentId: string,
  body: string,
  parentCommentId?: string,
): Promise<Comment> {
  const result = await apiClient.post<{ comment: Comment }>("/comments", {
    content_type: contentType,
    content_id: contentId,
    body,
    ...(parentCommentId ? { parent_comment_id: parentCommentId } : {}),
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not post your comment");
  return resolveComment(result.data.comment);
}

// Deletes a comment (the backend only hides it so replies under it stay readable).
export async function deleteComment(commentId: string): Promise<void> {
  const result = await apiClient.delete(`/comments/${encodeURIComponent(commentId)}`);
  if (!result.success) throw new Error(result.error ?? "Could not delete the comment");
}
