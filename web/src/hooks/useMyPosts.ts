"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { deletePost, fetchMyPosts, togglePostStatus } from "@/lib/api/services/posts.service";
import { toPlainMessage } from "@/lib/errors";

// The owner's posts, Active or Disabled, with enable / disable / delete (web version of hooks/usePosts.ts).
export function useMyPosts(filter: "active" | "disabled") {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const enabled = Boolean(user) && user?.profile_type === "business";

  const query = useQuery({ queryKey: ["business-content", "posts", viewer, filter], queryFn: () => fetchMyPosts(filter), enabled, staleTime: 0 });

  // Both change what every list and the dashboard numbers show.
  async function refreshEverywhere() {
    await queryClient.invalidateQueries({ queryKey: ["business-content"] });
    await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
    await queryClient.invalidateQueries({ queryKey: ["business-posts"] });
    await queryClient.invalidateQueries({ queryKey: ["post"] });
    await queryClient.invalidateQueries({ queryKey: ["feed"] });
  }
  const toggle = useMutation({ mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => togglePostStatus(id, isActive), onSuccess: refreshEverywhere });
  const remove = useMutation({ mutationFn: (id: string) => deletePost(id), onSuccess: refreshEverywhere });

  return {
    posts: query.data ?? [],
    isLoading: !enabled || query.isPending,
    error: query.isError ? toPlainMessage(query.error, "Could not load your posts.") : null,
    retry: () => query.refetch(),
    setActive: (id: string, isActive: boolean) => toggle.mutateAsync({ id, isActive }),
    remove: (id: string) => remove.mutateAsync(id),
    busyId: toggle.isPending ? toggle.variables?.id : remove.isPending ? remove.variables : undefined,
  };
}
