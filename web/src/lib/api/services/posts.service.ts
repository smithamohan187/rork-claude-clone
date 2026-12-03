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
