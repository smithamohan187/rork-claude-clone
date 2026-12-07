"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useLike } from "@/hooks/useLike";
import { useSaveToggle } from "@/hooks/useSaveToggle";
import type { FeedItem } from "@/lib/api/services/feed.service";
import { toggleSaveOffer } from "@/lib/api/services/savedOffer.service";
import { toggleSaveEvent } from "@/lib/api/services/savedEvent.service";
import { toggleSavePost } from "@/lib/api/services/savedPost.service";

// Like and Save for one card in the feed. The card's numbers live in a small cache entry of their
// own (seeded from the feed), so the shared like / save hooks can change them straight away.
export function useFeedCard(item: FeedItem) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const itemKey = ["feed-card", user?.profile_id ?? "member", item.item_type, item.item_id] as const;

  const card = useQuery({
    queryKey: itemKey,
    queryFn: () => Promise.resolve(item),
    initialData: item,
    staleTime: Infinity,
  });

  // When the feed brings fresh numbers for this card, take them over.
  useEffect(() => {
    queryClient.setQueryData(itemKey, item);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- itemKey is rebuilt every render; its parts are listed
  }, [item, queryClient, user?.profile_id]);

  const like = useLike(item.item_type, item.item_id, itemKey);
  const save = useSaveToggle(itemKey, () =>
    item.item_type === "offer"
      ? toggleSaveOffer(item.item_id)
      : item.item_type === "event"
        ? toggleSaveEvent(item.item_id)
        : toggleSavePost(item.item_id),
  );

  return { card: card.data ?? item, like, save };
}
