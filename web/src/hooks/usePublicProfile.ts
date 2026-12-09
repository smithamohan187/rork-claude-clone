"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchPublicProfile } from "@/lib/api/services/profile.service";
import { fetchMyReferrals } from "@/lib/api/services/referrals.service";
import { toPlainMessage } from "@/lib/errors";

// Another person's profile, plus (if there is one) the invite that connects you to them.
export function usePublicProfile(profileId: string | null) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const profile = useQuery({
    queryKey: ["public-profile", viewer, profileId],
    queryFn: () => fetchPublicProfile(profileId as string),
    enabled: Boolean(profileId),
    retry: false,
  });

  // The same list "My Referrals" uses; a failure here only hides the "How you're connected" card.
  const referrals = useQuery({
    queryKey: ["my-referrals", viewer],
    queryFn: () => fetchMyReferrals(),
    enabled: Boolean(profileId),
    retry: false,
  });
  const connection = referrals.data?.find((r) => r.profile_id === profileId) ?? null;

  return {
    profile: profile.data ?? null,
    isLoading: Boolean(profileId) && profile.isPending,
    error: !profileId
      ? "Profile not found"
      : profile.isError
        ? toPlainMessage(profile.error, "Could not load this profile.")
        : null,
    retry: () => profile.refetch(),
    connection,
  };
}
