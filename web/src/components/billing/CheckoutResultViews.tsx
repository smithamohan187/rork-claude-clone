"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchMySubscription, verifyCheckoutSession } from "@/lib/api/services/billing.service";
import { queueWelcomeToast } from "@/lib/welcomeToast";

const MAX_ATTEMPTS = 5;
const POLL_MS = 1500;
const BTN =
  "flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40";

function CenterBox({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">{children}</main>;
}

// Stripe sends the owner here after paying (web version of app/checkout-success.tsx). It confirms the plan
// straight with Stripe using the session_id in the address, then falls back to checking a few times (Stripe's
// own notice to the server can arrive a moment late).
export function CheckoutSuccessView() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const queryClient = useQueryClient();
  const { refreshSession } = useAuth();
  const [timedOut, setTimedOut] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function proceed() {
      try {
        await refreshSession();
      } catch {
        // Not worth stopping for: the dashboard loads its own numbers.
      }
      await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
      await queryClient.invalidateQueries({ queryKey: ["billing-subscription"] });
      queueWelcomeToast("Payment completed — your business is live!");
      router.replace("/dashboard");
    }

    async function confirm() {
      if (sessionId) {
        try {
          const verified = await verifyCheckoutSession(sessionId);
          if (cancelled) return;
          if (verified.verified && verified.subscription?.status) return void (await proceed());
        } catch {
          // Fall through to checking the plan below.
        }
      }
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (cancelled) return;
        try {
          const sub = await fetchMySubscription();
          if (cancelled) return;
          if (sub?.status === "active" || sub?.status === "trial") return void (await proceed());
        } catch {
          // A single failed check should not stop the others.
        }
        if (attempt < MAX_ATTEMPTS - 1) await new Promise((r) => setTimeout(r, POLL_MS));
      }
      if (!cancelled) setTimedOut(true);
    }

    void confirm();
    return () => {
      cancelled = true;
    };
  }, [sessionId, round, queryClient, refreshSession, router]);

  if (timedOut) {
    return (
      <CenterBox>
        <h1 className="text-[22px] font-bold">Still confirming your plan</h1>
        <p className="text-[14px] text-muted-foreground">
          We&apos;re still confirming your subscription with Stripe. This can take a few seconds longer — you can check again, or continue and it will finish activating shortly.
        </p>
        <button type="button" onClick={() => {
            setTimedOut(false);
            setRound((n) => n + 1);
          }} className={BTN}>Check again</button>
        <Link href="/dashboard" className="text-[14px] text-muted-foreground underline">Continue to your dashboard anyway</Link>
      </CenterBox>
    );
  }
  return (
    <CenterBox>
      <div role="status" className="flex flex-col items-center gap-3 text-muted-foreground">
        <Loader2 size={28} className="animate-spin text-brand-dark" aria-hidden />
        <p className="text-[15px]">Finishing setup…</p>
      </div>
    </CenterBox>
  );
}

// Stripe sends the owner here if they back out (web version of app/checkout-cancel.tsx).
export function CheckoutCancelView() {
  return (
    <CenterBox>
      <h1 className="text-[24px] font-bold">Checkout cancelled</h1>
      <p className="text-[14px] text-muted-foreground">No charge was made. You can pick a plan again whenever you&apos;re ready.</p>
      <Link href="/billing/start-trial" className={BTN}>Back to plan selection</Link>
    </CenterBox>
  );
}
