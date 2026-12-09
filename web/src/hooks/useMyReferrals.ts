"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyReferrals, type ReferralDirection } from "@/lib/api/services/referrals.service";
import { toPlainMessage } from "@/lib/errors";

// Everything the "My Referrals" page needs (web version of hooks/useMyReferrals.ts in the app): the list,
// the filter (all / joined via me / I joined via) and the search box, which waits 300ms after typing.
// `enabled` is false for business accounts, which are sent to their dashboard instead.
export function useMyReferrals(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const [direction, setDirection] = useState<ReferralDirection>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  // Wait a moment after the last key press before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useQuery({
    queryKey: ["my-referrals", viewer, direction, debounced],
    queryFn: () => fetchMyReferrals(direction, debounced),
    enabled,
    staleTime: 0,
    retry: false,
    placeholderData: keepPreviousData,
  });

  return {
    direction,
    setDirection,
    search,
    setSearch,
    // The text the list was really searched with (used for the "No matches" message).
    searchedFor: debounced,
    referrals: query.data ?? [],
    isLoading: enabled && query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load your referrals.") : null,
    retry: () => query.refetch(),
  };
}
