"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchPostById } from "@/lib/api/services/posts.service";
import { toPlainMessage } from "@/lib/errors";

// The query key of one post. The like, save and comment hooks use it to update the page.
export function postQueryKey(viewer: string, id: string) {
  return ["post", viewer, id] as const;
}

// Loads one post for the post page (signed-in visitors only; the page waits for sign-in first).
export function usePost(id: string) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: postQueryKey(viewer, id),
    queryFn: () => fetchPostById(id),
    retry: false,
  });
  return {
    itemKey: postQueryKey(viewer, id),
    post: query.data ?? null,
    isLoading: query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load this post.") : null,
    retry: () => query.refetch(),
  };
}
