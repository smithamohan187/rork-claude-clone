"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyReferralCode } from "@/lib/api/services/referrals.service";
import { toPlainMessage } from "@/lib/errors";

// The visitor's own invite code and link for the Invite Friends page (web version of hooks/useInviteFriends.ts).
// `enabled` is false for business accounts, which are sent to their dashboard instead.
export function useInviteLink(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const query = useQuery({
    queryKey: ["my-referral-code", viewer],
    queryFn: fetchMyReferralCode,
    enabled,
    retry: false,
  });

  return {
    referral: query.data ?? null,
    isLoading: enabled && query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load your invite link.") : null,
    retry: () => query.refetch(),
  };
}
