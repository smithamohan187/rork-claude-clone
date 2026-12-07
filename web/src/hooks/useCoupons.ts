"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNow } from "@/hooks/useNow";
import { useAuth } from "@/hooks/useAuth";
import { fetchMyCoupons } from "@/lib/api/services/coupons.service";
import { toPlainMessage } from "@/lib/errors";

// The signed-in customer's coupons (newest first) and how many are still active.
// `enabled` is false for business accounts, which have no coupons page.
export function useCoupons(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: ["my-coupons", viewer],
    queryFn: fetchMyCoupons,
    enabled,
  });

  const coupons = useMemo(() => query.data ?? [], [query.data]);
  // Active = the server says active and its time has not run out; the clock ticks only while one is running.
  const hasRunning = coupons.some((c) => c.status === "active");
  const now = useNow(hasRunning);
  const activeCount = useMemo(
    () => coupons.filter((c) => c.status === "active" && c.expiresAt > now).length,
    [coupons, now],
  );

  return {
    coupons,
    activeCount,
    isLoading: enabled && query.isPending,
    // On the Rewards page a failed count must not break anything, so the error is only used by the list page.
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load your coupons.") : null,
    retry: () => query.refetch(),
  };
}
