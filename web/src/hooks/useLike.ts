"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toggleLike, type LikeContentType } from "@/lib/api/services/likes.service";
import { toPlainMessage } from "@/lib/errors";

// What the cached item (offer, event or post) must have for the like button to work.
interface Likeable {
  like_count: number;
  liked_by_me: boolean;
}

// Like / unlike for one offer, event or post. The heart and the count change straight away
// (inside the cached item whose key is `itemKey`) and go back with a message if the server refuses.
export function useLike(contentType: LikeContentType, contentId: string, itemKey: readonly unknown[]) {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => toggleLike(contentType, contentId),
    onMutate: async () => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey: itemKey });
      const previous = queryClient.getQueryData<Likeable>(itemKey);
      if (previous) {
        queryClient.setQueryData<Likeable>(itemKey, {
          ...previous,
          liked_by_me: !previous.liked_by_me,
          like_count: Math.max(0, previous.like_count + (previous.liked_by_me ? -1 : 1)),
        });
      }
      return { previous };
    },
    onSuccess: (result) => {
      // The server's answer is the truth.
      queryClient.setQueryData<Likeable | undefined>(itemKey, (old) =>
        old ? { ...old, liked_by_me: result.liked, like_count: result.like_count } : old,
      );
      queryClient.invalidateQueries({ queryKey: ["likers", contentType, contentId] });
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(itemKey, context.previous);
      setErrorMessage(toPlainMessage(err, "Could not update your like. Please try again."));
    },
  });

  return {
    toggle: () => {
      if (!mutation.isPending) mutation.mutate();
    },
    isBusy: mutation.isPending,
    errorMessage,
  };
}
