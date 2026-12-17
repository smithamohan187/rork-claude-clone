"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessProfile, fetchRewardConfig } from "@/lib/api/services/businessProfile.service";
import { fetchBusinessScanUrl } from "@/lib/api/services/businessScan.service";
import { fetchMyBusiness } from "@/lib/api/services/invites.service";
import { toPlainMessage } from "@/lib/errors";

// Everything the "My QR Code" page needs (web version of the data behind app/business-qr/[id].tsx).
// `idParam` is a business id, or "me" for the signed-in business (used by the Profile menu).
export function useBusinessQr(idParam: string) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "nobody";
  const isMe = idParam === "me";

  // "me": find which business this account owns.
  const mine = useQuery({
    queryKey: ["my-business", viewer],
    queryFn: fetchMyBusiness,
    enabled: Boolean(user) && isMe && user?.profile_type === "business",
    retry: false,
  });
  const id = isMe ? (mine.data?.id ?? null) : idParam;

  const profile = useQuery({
    queryKey: ["business-profile", viewer, id],
    queryFn: () => fetchBusinessProfile(id as string),
    enabled: Boolean(user) && Boolean(id),
  });
  const business = profile.data ?? null;
  const isOwner = Boolean(business && user && user.user_id === business.owner_user_id);

  // Only the owner may ask for the link, so these wait until we know that.
  const scan = useQuery({
    queryKey: ["business-scan-url", id],
    queryFn: () => fetchBusinessScanUrl(id as string),
    enabled: isOwner && Boolean(id),
    retry: false,
  });
  const rewards = useQuery({
    queryKey: ["business-rewards", id],
    queryFn: () => fetchRewardConfig(id as string),
    enabled: isOwner && Boolean(id),
  });

  const failure = (isMe && mine.isError ? mine.error : null) ?? (profile.isError ? profile.error : null);
  return {
    id,
    business,
    isOwner,
    url: scan.data ?? null,
    welcomePoints: rewards.data?.config?.welcome_bonus_points ?? 0,
    // Not signed in as a business: nothing to show for "me".
    noBusiness: isMe && Boolean(user) && user?.profile_type !== "business",
    isLoading: !user || (isMe ? user.profile_type === "business" && mine.isPending : false) || (Boolean(id) && profile.isPending),
    notFound: Boolean(id) && profile.isSuccess && !business,
    errorMessage: failure ? toPlainMessage(failure, "Could not load this business.") : scan.isError ? toPlainMessage(scan.error, "Could not load your QR link.") : null,
    retry: () => {
      void profile.refetch();
      void scan.refetch();
    },
  };
}
