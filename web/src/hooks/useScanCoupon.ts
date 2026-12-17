"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { scanCoupon, type ScanResult } from "@/lib/api/services/coupons.service";
import { toPlainMessage } from "@/lib/errors";

// The server's code shape is TP-XXXXXX-XXXX (6 letters/digits, then 4). Typing or pasting is tidied up like the app:
// a leading "TP" is dropped and the dash is added.
export function formatCode(raw: string): string {
  let cleaned = raw.replace(/[^A-Z0-9]/gi, "").toUpperCase();
  if (cleaned.startsWith("TP")) cleaned = cleaned.slice(2);
  cleaned = cleaned.slice(0, 10);
  return cleaned.length <= 6 ? cleaned : `${cleaned.slice(0, 6)}-${cleaned.slice(6)}`;
}

export interface Accepted {
  id: string;
  customerName: string;
  rewardTitle: string;
  pointsDeducted: number;
  usedAt: number;
}

// Everything behind "Scan Coupon" on the website: typing the code (no camera) and redeeming it.
export function useScanCoupon() {
  const { user, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [code, setCodeState] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [accepted, setAccepted] = useState<Accepted[]>([]);

  const scan = useMutation({
    mutationFn: (c: string) => scanCoupon(c),
    onSuccess: async (r) => {
      setResult(r);
      if (r.ok) {
        setAccepted((list) => [r.coupon, ...list]);
        setCodeState("");
        // Redemption numbers on the dashboard change.
        await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
        await queryClient.invalidateQueries({ queryKey: ["dashboard-activity"] });
        await queryClient.invalidateQueries({ queryKey: ["dashboard-redemptions"] });
      }
    },
  });

  return {
    authLoading,
    isLoading: authLoading || !user,
    isBusiness: user?.profile_type === "business",
    code,
    setCode: (v: string) => {
      setCodeState(formatCode(v));
      if (result) setResult(null);
      if (scan.isError) scan.reset();
    },
    canSubmit: code.replace(/-/g, "").length >= 4 && !scan.isPending,
    submit: () => scan.mutate(`TP-${code}`),
    isChecking: scan.isPending,
    result,
    error: scan.isError ? toPlainMessage(scan.error, "Could not check this coupon. Please try again.") : null,
    dismiss: () => setResult(null),
    accepted,
  };
}
