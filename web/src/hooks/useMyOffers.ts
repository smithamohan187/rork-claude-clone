"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { deleteOffer, fetchMyOffers, toggleOfferStatus } from "@/lib/api/services/offers.service";
import { toPlainMessage } from "@/lib/errors";

export type OfferFilter = "active" | "expired" | "disabled";

// The owner's offers (Active / Expired / Disabled) with enable / disable / delete (web version of hooks/useOffers.ts).
export function useMyOffers(filter: OfferFilter) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const enabled = Boolean(user) && user?.profile_type === "business";

  const query = useQuery({ queryKey: ["business-content", "offers", viewer, filter], queryFn: () => fetchMyOffers(filter), enabled, staleTime: 0 });

  async function refreshEverywhere() {
    for (const key of ["business-content", "business-summary", "business-offers", "offer", "feed"]) {
      await queryClient.invalidateQueries({ queryKey: [key] });
    }
  }
  const toggle = useMutation({ mutationFn: ({ id, status }: { id: string; status: "active" | "disabled" }) => toggleOfferStatus(id, status), onSuccess: refreshEverywhere });
  const remove = useMutation({ mutationFn: (id: string) => deleteOffer(id), onSuccess: refreshEverywhere });

  return {
    offers: query.data ?? [],
    isLoading: !enabled || query.isPending,
    error: query.isError ? toPlainMessage(query.error, "Could not load your offers.") : null,
    retry: () => query.refetch(),
    setStatus: (id: string, status: "active" | "disabled") => toggle.mutateAsync({ id, status }),
    remove: (id: string) => remove.mutateAsync(id),
    busyId: toggle.isPending ? toggle.variables?.id : remove.isPending ? remove.variables : undefined,
  };
}
