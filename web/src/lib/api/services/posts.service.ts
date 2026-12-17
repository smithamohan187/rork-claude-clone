import { apiClient, resolveMediaUrl } from "../client";

// One post as GET /posts/:id sends it (same fields the mobile app uses).
export interface PostDetail {
  id: string;
  business_id: string;
  title: string;
  content: string;
  post_type: "promotion" | "announcement" | "general" | null;
  image_url: string | null; // already an absolute address
  video_url: string | null; // an uploaded file (absolute address) or a pasted link
  video_type: "upload" | "link" | null;
  is_active: boolean;
  created_at: string;
  like_count: number;
  liked_by_me: boolean;
  comment_count: number;
  is_owner: boolean;
  is_saved: boolean;
}

type RawPost = Partial<PostDetail> & Pick<PostDetail, "id" | "business_id" | "title" | "content" | "created_at">;

// Loads one post with its like / comment counts and the viewer's like and save state.
export async function fetchPostById(id: string): Promise<PostDetail> {
  const result = await apiClient.get<{ post: RawPost }>(`/posts/${encodeURIComponent(id)}`);
  if (!result.success || !result.data?.post) throw new Error(result.error ?? "Failed to load post");
  const p = result.data.post;
  const videoType = p.video_type ?? null;
  return {
    ...p,
    post_type: p.post_type ?? null,
    image_url: resolveMediaUrl(p.image_url ?? null),
    // An uploaded video is stored on the backend; a pasted link is already a full address.
    video_url: videoType === "upload" ? resolveMediaUrl(p.video_url ?? null) : (p.video_url ?? null),
    video_type: videoType,
    is_active: p.is_active ?? false,
    like_count: p.like_count ?? 0,
    liked_by_me: p.liked_by_me ?? false,
    comment_count: p.comment_count ?? 0,
    is_owner: p.is_owner ?? false,
    is_saved: p.is_saved ?? false,
  };
}

// ---- Writing posts (business owners; web version of api/services/postsService.ts) ----

export type PostType = "promotion" | "announcement" | "general";

export interface SavedPost {
  id: string;
  title: string;
}

export interface PostFields {
  title: string;
  content: string;
  post_type?: PostType;
}

// Creates a post (text only). The picture or video is added with updatePost / uploadPostVideo afterwards.
export async function createPost(payload: PostFields): Promise<SavedPost> {
  const result = await apiClient.post<{ post: SavedPost }>("/posts", payload);
  if (!result.success || !result.data?.post) throw new Error(result.error ?? "Failed to create post");
  return result.data.post;
}

// Changes a post. Send image_url / video_url as null to remove them.
export async function updatePost(
  id: string,
  payload: Partial<PostFields> & { image_url?: string | null; video_url?: string | null; video_type?: "upload" | "link" | null },
): Promise<void> {
  const result = await apiClient.put(`/posts/${encodeURIComponent(id)}`, payload);
  if (!result.success) throw new Error(result.error ?? "Failed to update post");
}

// Uploads a video file for the post (multipart, up to 100MB).
export async function uploadPostVideo(postId: string, file: File): Promise<void> {
  const form = new FormData();
  form.append("video", file, file.name);
  const result = await apiClient.post(`/posts/${encodeURIComponent(postId)}/video`, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 5 * 60_000,
  });
  if (!result.success) throw new Error(result.error ?? "Video upload failed");
}

// ---- The owner's own post list (GET /posts/my; web version of fetchMyPosts / togglePostStatus / deletePost) ----

export interface MyPost {
  id: string;
  title: string;
  content: string;
  post_type: PostType | null;
  image_url: string | null;
  video_url: string | null;
  video_type: "upload" | "link" | null;
  is_active: boolean;
  created_at: string;
  like_count: number;
  comment_count: number;
}

export async function fetchMyPosts(filter: "active" | "disabled"): Promise<MyPost[]> {
  const result = await apiClient.get<{ posts: Partial<MyPost>[] }>(`/posts/my?status=${filter}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load posts");
  return (result.data.posts ?? []).map((p) => ({
    id: p.id as string,
    title: p.title ?? "",
    content: p.content ?? "",
    post_type: p.post_type ?? null,
    image_url: resolveMediaUrl(p.image_url ?? null),
    video_url: p.video_url ?? null,
    video_type: p.video_type ?? null,
    is_active: p.is_active ?? false,
    created_at: p.created_at as string,
    like_count: p.like_count ?? 0,
    comment_count: p.comment_count ?? 0,
  }));
}

export async function togglePostStatus(id: string, isActive: boolean): Promise<void> {
  const result = await apiClient.patch(`/posts/${encodeURIComponent(id)}/status`, { is_active: isActive });
  if (!result.success) throw new Error(result.error ?? "Failed to update post status");
}

export async function deletePost(id: string): Promise<void> {
  const result = await apiClient.delete(`/posts/${encodeURIComponent(id)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to delete post");
}
