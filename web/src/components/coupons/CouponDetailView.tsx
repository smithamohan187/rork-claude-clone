"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, Ticket } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNow } from "@/hooks/useNow";
import { useCoupon } from "@/hooks/useCoupon";
import { SectionError } from "@/components/business-profile/parts";
import { Avatar } from "@/components/detail/Avatar";
import type { Coupon } from "@/lib/api/services/coupons.service";
import { CopyCodeButton } from "./CopyCodeButton";
import { QrCode, REWARD_ICON, REWARD_LABEL, StatusPill, effectiveStatus, formatCountdown, formatDateTime } from "./couponParts";

const CARD = "rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline";

// One coupon (web version of app/coupon/[id].tsx): the business, the reward, a QR code and the code,
// and a live 30-minute countdown while the coupon is active. The business scans it in person, so
// there is no "mark as used" button here. A business account is sent to its dashboard.
export function CouponDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const c = useCoupon(id, Boolean(user) && !isBusiness);
  const coupon = c.coupon;
  const now = useNow(coupon?.status === "active");
  const status = coupon ? effectiveStatus(coupon, now) : null;
  const checkExpiry = c.checkExpiry;

  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  // The countdown reached zero while the server still says "active": ask the server once to mark it expired.
  const timeIsUp = coupon?.status === "active" && status === "expired";
  useEffect(() => {
    if (timeIsUp) void checkExpiry();
  }, [timeIsUp, checkExpiry]);

  const back = (
    <Link
      href="/rewards/coupons"
      className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full pr-3 text-[14px] font-semibold text-brand-dark outline-none transition hover:underline focus-visible:ring-4 focus-visible:ring-primary/40"
    >
      <ArrowLeft size={18} aria-hidden />
      My Coupons
    </Link>
  );

  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      {back}
      {authLoading || !user || isBusiness || c.isLoading ? (
        <div role="status" aria-label="Loading your coupon" className="grid animate-pulse grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-80 rounded-[20px] bg-input-fill" />
          <div className="h-96 rounded-[20px] bg-input-fill" />
        </div>
      ) : c.notFound ? (
        <div className="flex flex-col items-center gap-3 rounded-[20px] bg-input-fill px-6 py-14 text-center">
          <Ticket size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />
          <h1 className="text-[20px] font-bold text-foreground">Coupon not found</h1>
          <p className="max-w-sm text-[14px] text-muted-foreground">
            This coupon does not exist or belongs to someone else. Check your list of coupons.
          </p>
          <Link
            href="/rewards/coupons"
            className="flex min-h-11 items-center rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            Go to My Coupons
          </Link>
        </div>
      ) : c.errorMessage || !coupon || !status ? (
        <SectionError message={c.errorMessage ?? "Could not load this coupon."} onRetry={c.retry} />
      ) : (
        <CouponBody coupon={coupon} status={status} now={now} />
      )}
    </main>
  );
}

// The coupon itself: details on the left, QR and code on the right (stacked on phones).
function CouponBody({ coupon, status, now }: { coupon: Coupon; status: "active" | "expired" | "used"; now: number }) {
  const Icon = REWARD_ICON[coupon.rewardType] ?? REWARD_ICON.voucher;
  const secondsLeft = Math.max(0, Math.floor((coupon.expiresAt - now) / 1000));
  const urgent = status === "active" && secondsLeft < 300;
  const timerColor = urgent ? "text-destructive" : secondsLeft < 600 ? "text-[#B7791F]" : "text-primary";

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      {/* Business and reward details. */}
      <section className={`${CARD} flex min-w-0 flex-col gap-5 p-6 md:p-8`}>
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/business-profile/${coupon.businessId}`}
            className="flex min-w-0 cursor-pointer items-center gap-3 rounded-xl outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <Avatar name={coupon.businessName} url={coupon.businessLogoUrl} size={56} />
            <span className="min-w-0 truncate text-[18px] font-bold text-foreground">{coupon.businessName}</span>
          </Link>
          <StatusPill status={status} />
        </div>
        <div className="flex flex-col gap-2">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-light-green px-3 py-1 text-[12px] font-semibold text-brand-dark">
            <Icon size={14} aria-hidden />
            {REWARD_LABEL[coupon.rewardType]}
          </span>
          <h1 className="break-words text-[24px] font-bold tracking-[-0.4px] text-foreground md:text-[28px]">{coupon.rewardTitle}</h1>
          {coupon.rewardDescription ? (
            <p className="break-words text-[15px] text-muted-foreground">{coupon.rewardDescription}</p>
          ) : null}
        </div>
        <dl className="grid grid-cols-1 gap-3 border-t border-hairline pt-4 text-[14px] sm:grid-cols-2">
          {coupon.pointsDeducted > 0 ? (
            <div>
              <dt className="text-muted-foreground">Points spent</dt>
              <dd className="font-bold text-gold">-{coupon.pointsDeducted.toLocaleString()} pts</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted-foreground">Redeemed</dt>
            <dd className="font-semibold text-foreground">{formatDateTime(coupon.createdAt)}</dd>
          </div>
          {status === "used" && coupon.usedAt ? (
            <div>
              <dt className="text-muted-foreground">Used</dt>
              <dd className="font-semibold text-foreground">{formatDateTime(coupon.usedAt)}</dd>
            </div>
          ) : (
            <div>
              <dt className="text-muted-foreground">{status === "expired" ? "Expired" : "Valid until"}</dt>
              <dd className="font-semibold text-foreground">{formatDateTime(coupon.expiresAt)}</dd>
            </div>
          )}
        </dl>
        <p className="text-[13px] text-muted-foreground">Valid only at {coupon.businessName}. Single use only.</p>
      </section>

      {/* QR, code and countdown. */}
      <section className={`${CARD} flex min-w-0 flex-col items-center gap-5 p-6 md:p-8`} aria-label="Show this to store staff">
        <p className="text-[13px] font-semibold uppercase tracking-[1px] text-muted-foreground">Show this to store staff</p>
        <div className="relative aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl border border-hairline bg-white p-2">
          <div className={status === "active" ? "" : "opacity-25"}>
            <QrCode value={coupon.couponCode} label={`QR code for coupon ${coupon.couponCode}`} />
          </div>
          {status === "used" ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="-rotate-12 rounded-lg bg-primary px-4 py-2 text-[18px] font-extrabold tracking-[1px] text-white">REDEEMED</span>
            </span>
          ) : null}
          {status === "expired" ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="-rotate-12 rounded-lg bg-destructive px-4 py-2 text-[18px] font-extrabold tracking-[1px] text-white">EXPIRED</span>
            </span>
          ) : null}
        </div>

        <div className="flex w-full max-w-[360px] flex-col items-center gap-2">
          <p className={`break-all text-center font-mono text-[24px] font-extrabold tracking-[2px] text-foreground ${status === "active" ? "" : "opacity-50"}`} data-testid="coupon-code">
            {coupon.couponCode}
          </p>
          <p className="text-[12px] text-muted-foreground">Coupon code</p>
          {status === "active" ? <CopyCodeButton code={coupon.couponCode} className="w-full sm:w-auto" /> : null}
        </div>

        {status === "active" ? (
          <div className="flex flex-col items-center gap-1" role="timer" aria-label="Time left on this coupon">
            {urgent ? (
              <p className="rounded-xl bg-error-tint px-3 py-1.5 text-center text-[13px] font-semibold text-destructive">
                Coupon expiring soon! Show it to staff now.
              </p>
            ) : null}
            <p className={`text-[44px] font-extrabold tabular-nums leading-none ${timerColor}`}>{formatCountdown(secondsLeft * 1000)}</p>
            <p className="text-[13px] text-muted-foreground">remaining</p>
          </div>
        ) : null}

        {status === "used" ? (
          <p className="flex items-center gap-2 text-[14px] font-semibold text-brand-dark">
            <CheckCircle2 size={20} aria-hidden />
            Used on {coupon.usedAt ? formatDateTime(coupon.usedAt) : "an earlier date"}
          </p>
        ) : null}

        {status === "expired" ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <Clock size={22} className="text-destructive" aria-hidden />
            <p className="text-[16px] font-bold text-foreground">Coupon expired</p>
            <p className="max-w-xs text-[13px] text-muted-foreground">
              This coupon is no longer valid. Your points have not been refunded.
            </p>
            <Link
              href="/rewards"
              className="mt-1 flex min-h-11 items-center rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              Back to Rewards
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
