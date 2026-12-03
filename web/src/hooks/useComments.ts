"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { addComment, deleteComment, fetchComments, type CommentContentType } from "@/lib/api/services/comments.service";
import { toPlainMessage } from "@/lib/errors";

const PAGE_SIZE = 20;

// Comments of one offer, event or post: a page at a time, plus add (or reply) and delete.
// After a change the list is loaded again and the item itself (`itemKey`, which holds the comment
// count) is refreshed.
export function useComments(contentType: CommentContentType, contentId: string, itemKey: readonly unknown[]) {
  const queryClient = useQueryClient();
  const listKey = ["comments", contentType, contentId] as const;

  const query = useInfiniteQuery({
    queryKey: listKey,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchComments(contentType, contentId, PAGE_SIZE, pageParam),
    getNextPageParam: (lastPage, allPages) => (lastPage.length === PAGE_SIZE ? allPages.length * PAGE_SIZE : undefined),
  });

  // Reload the list and the comment count after anything changed.
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: listKey });
    queryClient.invalidateQueries({ queryKey: itemKey });
  };

  const add = useMutation({
    mutationFn: (vars: { body: string; parentCommentId?: string }) =>
      addComment(contentType, contentId, vars.body, vars.parentCommentId),
    onSuccess: refresh,
  });

  const remove = useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: refresh,
  });

  return {
    comments: query.data?.pages.flat() ?? [],
    isLoading: query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load comments.") : null,
    retry: () => query.refetch(),
    hasMore: Boolean(query.hasNextPage),
    loadMore: () => query.fetchNextPage(),
    isLoadingMore: query.isFetchingNextPage,
    // Resolves when the comment is saved; throws a plain-words error when not.
    post: async (body: string, parentCommentId?: string) => {
      try {
        await add.mutateAsync({ body, parentCommentId });
      } catch (err) {
        throw new Error(toPlainMessage(err, "Could not post your comment. Please try again."));
      }
    },
    isPosting: add.isPending,
    remove: async (commentId: string) => {
      try {
        await remove.mutateAsync(commentId);
      } catch (err) {
        throw new Error(toPlainMessage(err, "Could not delete the comment. Please try again."));
      }
    },
  };
}
