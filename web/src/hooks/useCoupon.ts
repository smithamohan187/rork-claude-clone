"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { checkCouponExpiry, fetchCoupon } from "@/lib/api/services/coupons.service";
import { toPlainMessage } from "@/lib/errors";

// One coupon. While it is active the page asks again every 10 seconds, so it switches to "Used"
// shortly after the business scans it. `checkExpiry` tells the server the 30 minutes are over
// (called once by the page when the countdown reaches zero), then loads the coupon again.
export function useCoupon(id: string, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const checkedFor = useRef<string | null>(null);

  const query = useQuery({
    queryKey: ["coupon", viewer, id],
    queryFn: () => fetchCoupon(id),
    enabled,
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === "active" ? 10_000 : false),
  });

  // Forget the "already checked" mark when another coupon is opened.
  useEffect(() => {
    checkedFor.current = null;
  }, [id]);

  const refetch = query.refetch;
  const checkExpiry = useCallback(async () => {
    if (checkedFor.current === id) return;
    checkedFor.current = id;
    try {
      await checkCouponExpiry(id);
    } catch {
      // The page already shows the coupon as expired by the clock; the server catches up on the next load.
    }
    await refetch();
    queryClient.invalidateQueries({ queryKey: ["my-coupons", viewer] });
  }, [id, refetch, queryClient, viewer]);

  const message = query.isError ? toPlainMessage(query.error, "Could not load this coupon.") : null;
  return {
    coupon: query.data ?? null,
    isLoading: enabled && query.isPending,
    errorMessage: message,
    // The server says 404 "Coupon not found" for a bad, unknown or someone else's id.
    notFound: query.isError && /not found/i.test(message ?? ""),
    retry: () => query.refetch(),
    checkExpiry,
  };
}
