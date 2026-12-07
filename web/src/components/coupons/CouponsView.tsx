"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Gift, Ticket } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNow } from "@/hooks/useNow";
import { useCoupons } from "@/hooks/useCoupons";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import { Avatar } from "@/components/detail/Avatar";
import type { Coupon } from "@/lib/api/services/coupons.service";
import { CopyCodeButton } from "./CopyCodeButton";
import { REWARD_ICON, StatusPill, effectiveStatus, formatCountdown, formatShortDate } from "./couponParts";

const CARD = "rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline";

// "My Coupons" (web version of app/(tabs)/rewards/coupons.tsx): every coupon of the signed-in customer,
// newest first. A business account has no rewards tab in the app, so it is sent to its dashboard.
export function CouponsView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const list = useCoupons(Boolean(user) && !isBusiness);
  // One clock for the whole page, only ticking while some coupon is still running.
  const hasRunning = list.coupons.some((c) => c.status === "active");
  const now = useNow(hasRunning);

  // Business accounts see their dashboard where the app shows rewards.
  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  const waiting = authLoading || !user || isBusiness || list.isLoading;
  const active = list.coupons.filter((c) => effectiveStatus(c, now) === "active");
  const soonest = active.length > 0 ? Math.min(...active.map((c) => c.expiresAt)) : null;
  const urgent = soonest !== null && soonest - now < 5 * 60 * 1000;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/rewards"
            aria-label="Back to Rewards"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <ArrowLeft size={20} aria-hidden />
          </Link>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">My Coupons</h1>
        </div>
        {!waiting && !list.errorMessage && list.coupons.length > 0 ? (
          <div className="flex items-center gap-2 text-[14px] font-semibold text-muted-foreground">
            <span>{list.coupons.length} {list.coupons.length === 1 ? "coupon" : "coupons"}</span>
            {active.length > 0 ? (
              <span className="flex items-center gap-1.5 rounded-full bg-light-green px-3 py-1 text-brand-dark">
                <span className="size-2 rounded-full bg-primary" aria-hidden />
                {active.length} active
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {waiting ? (
        <div role="status" aria-label="Loading your coupons" className="grid animate-pulse grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-52 rounded-[20px] bg-input-fill" />)}
        </div>
      ) : list.errorMessage ? (
        <SectionError message={list.errorMessage} onRetry={list.retry} />
      ) : list.coupons.length === 0 ? (
        <EmptyBox
          icon={<Ticket size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
          title="No coupons yet"
          hint="Redeem your points to get coupons. They will appear here for easy access."
        />
      ) : (
        <>
          {active.length > 0 ? (
            <p
              role="status"
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${urgent ? "bg-error-tint text-destructive" : "bg-[#FEF3C7] text-[#92400E]"}`}
            >
              <Clock size={14} aria-hidden />
              {urgent ? "Hurry, less than 5 minutes remaining!" : "Use your coupon within 30 minutes or it will expire."}
            </p>
          ) : null}
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {list.coupons.map((coupon) => (
              <CouponCard key={coupon.id} coupon={coupon} now={now} />
            ))}
          </ul>
        </>
      )}

      {!waiting ? (
        <Link
          href="/rewards"
          className="mt-2 flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <Gift size={16} aria-hidden />
          Go to Rewards
        </Link>
      ) : null}
    </main>
  );
}

// One coupon in the list. The whole card opens the coupon; the Copy button sits on top of it.
function CouponCard({ coupon, now }: { coupon: Coupon; now: number }) {
  const status = effectiveStatus(coupon, now);
  const Icon = REWARD_ICON[coupon.rewardType] ?? REWARD_ICON.voucher;
  const remaining = coupon.expiresAt - now;
  const dim = status !== "active";

  return (
    <li className={`${CARD} group relative flex flex-col gap-3 p-5 transition hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)] ${dim ? "opacity-75" : ""}`}>
      {/* Stretched link: makes the whole card clickable without putting a button inside a link. */}
      <Link
        href={`/coupon/${coupon.id}`}
        aria-label={`Open coupon ${coupon.rewardTitle} at ${coupon.businessName}`}
        className="absolute inset-0 z-0 cursor-pointer rounded-[20px] outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
      />
      <div className="pointer-events-none flex items-center gap-3">
        <Avatar name={coupon.businessName} url={coupon.businessLogoUrl} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-muted-foreground">{coupon.businessName}</p>
          <p className="truncate text-[16px] font-extrabold tracking-[-0.3px] text-foreground">{coupon.rewardTitle}</p>
        </div>
        <StatusPill status={status} />
      </div>
      <p className="pointer-events-none flex items-start gap-2 text-[13px] text-muted-foreground">
        <Icon size={16} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden />
        <span className="line-clamp-2">{coupon.rewardDescription || "Reward coupon"}</span>
      </p>
      <div className="relative z-10 flex items-center gap-2">
        <span className={`pointer-events-none min-w-0 flex-1 truncate rounded-xl bg-input-fill px-3 py-2.5 text-center font-mono text-[14px] font-bold tracking-[1px] text-foreground ${dim ? "opacity-60" : ""}`}>
          {coupon.couponCode}
        </span>
        <CopyCodeButton code={coupon.couponCode} />
      </div>
      <div className="pointer-events-none flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
        {status === "active" ? (
          <span className={`flex items-center gap-1.5 font-semibold ${remaining < 300000 ? "text-destructive" : "text-[#B7791F]"}`}>
            <Clock size={13} aria-hidden />
            Expires in {formatCountdown(remaining)}
          </span>
        ) : (
          <span className="flex items-center gap-1.5">
            <Clock size={13} aria-hidden />
            {status === "used" ? "Used" : "Expired"}
          </span>
        )}
        <span>{formatShortDate(coupon.createdAt)}</span>
      </div>
    </li>
  );
}
