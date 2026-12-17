"use client";

import { useState } from "react";
import { useInfiniteQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { MEDIA_PAGE_SIZE, deleteMedia, fetchMyUploads, uploadMedia, type MediaItem } from "@/lib/api/services/businessMedia.service";
import { toPlainMessage } from "@/lib/errors";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // the server's limit
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Page = { items: MediaItem[]; hasMore: boolean };

// The business's "My Uploads" photo library (web version of the picker in app/create-post.tsx): list, add, delete.
export function useMediaLibrary() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const key = ["business-media", viewer];
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const query = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => fetchMyUploads(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.hasMore ? all.length * MEDIA_PAGE_SIZE : undefined),
    enabled: Boolean(user) && user?.profile_type === "business",
    staleTime: 0,
  });

  // Checks and uploads one picture; returns it, or null with the reason in `error`.
  async function upload(file: File): Promise<MediaItem | null> {
    setError(null);
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("Unsupported file. Please choose a JPG, PNG or WebP image.");
      return null;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Image is too large. Please choose a file under 10MB.");
      return null;
    }
    setUploading(true);
    try {
      const item = await uploadMedia(file);
      queryClient.setQueryData<InfiniteData<Page, number>>(key, (old) =>
        old ? { ...old, pages: old.pages.map((p, i) => (i === 0 ? { ...p, items: [item, ...p.items] } : p)) } : old,
      );
      return item;
    } catch (err) {
      setError(toPlainMessage(err, "Could not upload your photo. Please try again."));
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      await deleteMedia(id);
      queryClient.setQueryData<InfiniteData<Page, number>>(key, (old) =>
        old ? { ...old, pages: old.pages.map((p) => ({ ...p, items: p.items.filter((m) => m.id !== id) })) } : old,
      );
    } catch (err) {
      setError(toPlainMessage(err, "Could not delete the photo."));
      void query.refetch();
    }
  }

  return {
    items: query.data?.pages.flatMap((p) => p.items) ?? [],
    isLoading: query.isPending,
    hasMore: Boolean(query.hasNextPage),
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
    uploading,
    error,
    upload,
    remove,
  };
}
