import { apiClient, resolveMediaUrl } from "../client";

// The business's private photo library ("My Uploads"), reused across posts, offers and events
// (web version of api/services/businessMediaService.ts).
export interface MediaItem {
  id: string;
  image_url: string; // absolute address
}

export const MEDIA_PAGE_SIZE = 20;

export async function fetchMyUploads(offset = 0): Promise<{ items: MediaItem[]; hasMore: boolean }> {
  const result = await apiClient.get<{ items: MediaItem[]; hasMore: boolean }>(`/business-media?limit=${MEDIA_PAGE_SIZE}&offset=${offset}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load your uploads");
  return {
    items: (result.data.items ?? []).map((m) => ({ id: m.id, image_url: resolveMediaUrl(m.image_url) ?? m.image_url })),
    hasMore: Boolean(result.data.hasMore),
  };
}

// Adds a photo (JPG, PNG or WebP, up to 10MB) to the library.
export async function uploadMedia(file: File): Promise<MediaItem> {
  const form = new FormData();
  form.append("image", file, file.name);
  const result = await apiClient.post<{ media: MediaItem }>("/business-media", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!result.success || !result.data?.media) throw new Error(result.error ?? "Upload failed");
  const m = result.data.media;
  return { id: m.id, image_url: resolveMediaUrl(m.image_url) ?? m.image_url };
}

export async function deleteMedia(id: string): Promise<void> {
  const result = await apiClient.delete(`/business-media/${encodeURIComponent(id)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to delete photo");
}
