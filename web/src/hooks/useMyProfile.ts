"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyProfile } from "@/lib/api/services/profile.service";
import { toPlainMessage } from "@/lib/errors";

// The signed-in person's own profile (name, bio, location, interests, counts).
export function useMyProfile(enabled = true) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["my-profile", user?.profile_id ?? "member"],
    queryFn: fetchMyProfile,
    enabled,
  });
  return {
    profile: query.data ?? null,
    isLoading: query.isPending && enabled,
    error: query.isError ? toPlainMessage(query.error, "Could not load your profile.") : null,
    retry: () => query.refetch(),
  };
}
