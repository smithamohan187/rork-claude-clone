"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Ban, CheckCircle2, Clock, Keyboard, Loader2, XCircle } from "lucide-react";
import { useScanCoupon } from "@/hooks/useScanCoupon";
import type { ScanResult } from "@/lib/api/services/coupons.service";
import { SectionLoading } from "@/components/business-profile/parts";

function dateTime(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" });
}

// One panel per outcome, same words and colours as the app's result screen.
function ResultPanel({ result, onDismiss }: { result: ScanResult; onDismiss: () => void }) {
  let cfg: { tone: string; icon: React.ReactNode; title: string; subtitle?: string; reward?: string; extra?: string; cta: string };
  if (result.ok) {
    cfg = { tone: "bg-[#064E3B]", icon: <CheckCircle2 size={56} aria-hidden />, title: "Coupon Accepted ✓", subtitle: result.coupon.customerName || "Customer", reward: result.coupon.rewardTitle, extra: `−${result.coupon.pointsDeducted} pts deducted from customer`, cta: "Done" };
  } else if (result.error === "already_used") {
    cfg = { tone: "bg-[#78350F]", icon: <AlertTriangle size={52} aria-hidden />, title: "Already Redeemed", subtitle: `Used on ${dateTime(result.usedAt)}`, cta: "OK" };
  } else if (result.error === "expired") {
    cfg = { tone: "bg-[#7F1D1D]", icon: <Clock size={52} aria-hidden />, title: "Coupon Expired", subtitle: `Expired ${dateTime(result.expiredAt)}`, cta: "OK" };
  } else if (result.error === "wrong_business") {
    cfg = { tone: "bg-[#1A1A2E]", icon: <Ban size={52} aria-hidden />, title: "Wrong Business", subtitle: "This coupon is not valid for your business.", cta: "OK" };
  } else {
    cfg = { tone: "bg-[#7F1D1D]", icon: <XCircle size={52} aria-hidden />, title: "Invalid Code", subtitle: "This does not appear to be a valid TouchPoint coupon code.", cta: "OK" };
  }
  return (
    <div role={result.ok ? "status" : "alert"} className={`flex flex-col items-center gap-2 rounded-[20px] px-6 py-8 text-center text-white ${cfg.tone}`}>
      {cfg.icon}
      <p className="mt-2 text-[22px] font-extrabold">{cfg.title}</p>
      {cfg.subtitle ? <p className="text-[15px] font-semibold text-white/85">{cfg.subtitle}</p> : null}
      {cfg.reward ? <p className="text-[14px] text-white/75">{cfg.reward}</p> : null}
      {cfg.extra ? <p className="text-[14px] text-white/75">{cfg.extra}</p> : null}
      <button type="button" onClick={onDismiss} className="mt-4 min-h-12 cursor-pointer rounded-full bg-white px-10 text-[15px] font-bold text-foreground outline-none hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-white/50">
        {cfg.cta}
      </button>
    </div>
  );
}

// "Scan Coupon" (web version of app/scan-coupon.tsx). A browser cannot scan the QR code here, so the owner types the
// code shown on the customer's coupon. A valid code is accepted (marked used) immediately, exactly like a scan.
export function ScanCouponView() {
  const router = useRouter();
  const s = useScanCoupon();
  const input = useRef<HTMLInputElement>(null);

  // Customers have nothing to scan.
  useEffect(() => {
    if (!s.isLoading && !s.isBusiness) router.replace("/feed");
  }, [s.isLoading, s.isBusiness, router]);

  // Ready for the next coupon after a result is closed.
  useEffect(() => {
    if (!s.result) input.current?.focus();
  }, [s.result]);

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="Back to your dashboard" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Scan Coupon</h1>
          <p className="text-[13px] text-muted-foreground">Redeem a customer&apos;s coupon in-store</p>
        </div>
      </div>

      {s.isLoading || !s.isBusiness ? (
        <SectionLoading label="Loading" />
      ) : (
        <>
          {s.result ? (
            <ResultPanel result={s.result} onDismiss={s.dismiss} />
          ) : (
            <section className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6" aria-labelledby="sc-title">
              <h2 id="sc-title" className="flex items-center gap-2 text-[17px] font-bold"><Keyboard size={18} aria-hidden /> Enter the coupon code</h2>
              <p className="mt-1 text-[14px] text-muted-foreground">
                Ask the customer to open the coupon in their TouchPoints app (Rewards, then My Coupons) and read out the code under the QR. The website can&apos;t use a camera, so type it here.
              </p>
              <form noValidate onSubmit={(e) => { e.preventDefault(); if (s.canSubmit) s.submit(); }} className="mt-4 flex flex-col gap-3">
                <label htmlFor="sc-code" className="text-[13px] font-semibold">Coupon code</label>
                <div className="flex h-14 items-center overflow-hidden rounded-xl bg-input-fill focus-within:ring-4 focus-within:ring-primary/40">
                  <span aria-hidden className="pl-4 text-[20px] font-bold tracking-[2px] text-muted-foreground">TP-</span>
                  <input
                    ref={input}
                    id="sc-code"
                    value={s.code}
                    onChange={(e) => s.setCode(e.target.value)}
                    placeholder="XXXXXX-XXXX"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    aria-describedby="sc-hint"
                    className="h-full min-w-0 flex-1 bg-transparent px-1 text-[20px] font-bold tracking-[2px] uppercase outline-none placeholder:text-[16px] placeholder:font-normal placeholder:tracking-normal placeholder:text-placeholder"
                  />
                </div>
                <p id="sc-hint" className="text-[12px] text-muted-foreground">Format: TP-XXXXXX-XXXX. Pasting the full code works too.</p>
                {s.error ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{s.error}</p> : null}
                <button type="submit" disabled={!s.canSubmit} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50">
                  {s.isChecking ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
                  {s.isChecking ? "Checking…" : "Redeem Coupon"}
                </button>
                <p className="text-center text-[12px] text-muted-foreground">A valid coupon is marked as used straight away and cannot be undone.</p>
              </form>
            </section>
          )}

          {s.accepted.length > 0 ? (
            <section aria-labelledby="sc-recent" className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6">
              <h2 id="sc-recent" className="mb-3 text-[15px] font-bold">Accepted in this session</h2>
              <ul className="divide-y divide-hairline">
                {s.accepted.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[14px]">
                    <span className="min-w-0"><span className="font-semibold">{a.customerName || "Customer"}</span> · {a.rewardTitle}</span>
                    <span className="text-[13px] text-muted-foreground">−{a.pointsDeducted} pts · {dateTime(a.usedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
