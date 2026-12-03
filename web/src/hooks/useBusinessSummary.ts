"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessProfile } from "@/lib/api/services/businessProfile.service";

// Just the business behind an offer, event or post (name, logo, category, city).
// It uses the same cache entry as the business profile page, so it is free when the visitor came from there.
export function useBusinessSummary(businessId: string | undefined) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: ["business-profile", viewer, businessId],
    queryFn: () => fetchBusinessProfile(businessId as string),
    enabled: Boolean(businessId),
  });
  return { business: query.data ?? null, isLoading: Boolean(businessId) && query.isPending };
}
