"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchOfferById } from "@/lib/api/services/offers.service";
import { toPlainMessage } from "@/lib/errors";

// The query key of one offer. The like, save and comment hooks use it to update the page.
export function offerQueryKey(viewer: string, id: string) {
  return ["offer", viewer, id] as const;
}

// Loads one offer for the offer page (signed-in visitors only; the page waits for sign-in first).
export function useOffer(id: string) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: offerQueryKey(viewer, id),
    queryFn: () => fetchOfferById(id),
    retry: false,
  });
  return {
    itemKey: offerQueryKey(viewer, id),
    viewer,
    offer: query.data ?? null,
    isLoading: query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load this offer.") : null,
    retry: () => query.refetch(),
  };
}
