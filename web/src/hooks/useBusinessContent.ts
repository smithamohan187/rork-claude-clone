"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchBusinessEvents,
  fetchBusinessOffers,
  fetchBusinessPosts,
} from "@/lib/api/services/businessContent.service";
import { toPlainMessage } from "@/lib/errors";

// Offers, events and posts of one business. Like the app, they are only shown to subscribers
// (and the owner), so nothing is loaded until `enabled` is true.
export function useBusinessContent(businessId: string, enabled: boolean) {
  const offers = useQuery({
    queryKey: ["business-offers", businessId],
    queryFn: () => fetchBusinessOffers(businessId),
    enabled,
  });
  const events = useQuery({
    queryKey: ["business-events", businessId],
    queryFn: () => fetchBusinessEvents(businessId),
    enabled,
  });
  const posts = useQuery({
    queryKey: ["business-posts", businessId],
    queryFn: () => fetchBusinessPosts(businessId),
    enabled,
  });

  return {
    offers: { items: offers.data ?? [], loading: enabled && offers.isPending, error: offers.isError ? toPlainMessage(offers.error, "Could not load offers.") : null, retry: () => offers.refetch() },
    events: { items: events.data ?? [], loading: enabled && events.isPending, error: events.isError ? toPlainMessage(events.error, "Could not load events.") : null, retry: () => events.refetch() },
    posts: { items: posts.data ?? [], loading: enabled && posts.isPending, error: posts.isError ? toPlainMessage(posts.error, "Could not load posts.") : null, retry: () => posts.refetch() },
  };
}
