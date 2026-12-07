"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchSavedBusinesses, unsaveBusiness, type SavedBusinessItem } from "@/lib/api/services/savedBusiness.service";
import { fetchSavedEvents, toggleSaveEvent, type SavedEventItem } from "@/lib/api/services/savedEvent.service";
import { fetchSavedOffers, toggleSaveOffer, type SavedOfferItem } from "@/lib/api/services/savedOffer.service";
import { fetchSavedPosts, toggleSavePost, type SavedPostItem } from "@/lib/api/services/savedPost.service";
import { toPlainMessage } from "@/lib/errors";

// What every tab of the Bookmarks page needs.
interface SavedList<T> {
  items: T[];
  isLoading: boolean;
  errorMessage: string | null;
  retry: () => void;
  // Takes one item out of the bookmarks (it disappears at once and comes back if the server refuses).
  remove: (id: string) => void;
}

// One tab's list: loads it, and removes single items with an instant update that is undone on failure.
// `unsave` is the service call that removes one bookmark; `detailKeys` are the cached detail pages to refresh.
function useSavedList<T extends { id: string }>(
  kind: string,
  enabled: boolean,
  load: () => Promise<T[]>,
  unsave: (id: string) => Promise<unknown>,
  failMessage: string,
  loadMessage: string,
  onActionError: (message: string | null) => void,
  detailKeys: string[],
): SavedList<T> {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const key = ["saved", viewer, kind];

  const query = useQuery({ queryKey: key, queryFn: load, enabled, staleTime: 0 });

  const mutation = useMutation({
    mutationFn: unsave,
    onMutate: async (id: string) => {
      onActionError(null);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<T[]>(key);
      queryClient.setQueryData<T[]>(key, (old) => (old ?? []).filter((item) => item.id !== id));
      return { previous };
    },
    onError: (err, _id, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      onActionError(toPlainMessage(err, failMessage));
    },
    onSettled: () => {
      // The list, the open detail pages and the feed must agree about what is saved.
      queryClient.invalidateQueries({ queryKey: key });
      for (const k of detailKeys) queryClient.invalidateQueries({ queryKey: [k] });
    },
  });

  return {
    items: query.data ?? [],
    isLoading: enabled && query.isPending,
    errorMessage: query.isError && !query.data ? toPlainMessage(query.error, loadMessage) : null,
    retry: () => query.refetch(),
    remove: (id: string) => mutation.mutate(id),
  };
}

// Everything the Bookmarks page shows: favourite businesses, saved offers, events and posts
// (web version of useSavedBusinesses / useSavedOffers / useSavedEvents / useSavedPosts in the app).
// `enabled` is false for business accounts, which have no Bookmarks page.
export function useSavedItems(enabled: boolean) {
  // One message line for a failed removal, whichever tab it happened on.
  const [actionError, setActionError] = useState<string | null>(null);

  const businesses = useSavedList<SavedBusinessItem>(
    "businesses", enabled, fetchSavedBusinesses, unsaveBusiness,
    "Could not remove this favourite. Please try again.", "Could not load your favourites.", setActionError, ["saved-business"],
  );
  const offers = useSavedList<SavedOfferItem>(
    "offers", enabled, fetchSavedOffers, toggleSaveOffer,
    "Could not remove this offer. Please try again.", "Could not load your saved offers.", setActionError, ["offer", "feed"],
  );
  const events = useSavedList<SavedEventItem>(
    "events", enabled, fetchSavedEvents, toggleSaveEvent,
    "Could not remove this event. Please try again.", "Could not load your saved events.", setActionError, ["event", "feed"],
  );
  const posts = useSavedList<SavedPostItem>(
    "posts", enabled, fetchSavedPosts, toggleSavePost,
    "Could not remove this post. Please try again.", "Could not load your saved posts.", setActionError, ["post", "feed"],
  );

  return { businesses, offers, events, posts, actionError, clearActionError: () => setActionError(null) };
}
