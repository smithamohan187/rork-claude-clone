"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Building2, Ticket, Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRewards } from "@/hooks/useRewards";
import { useCoupons } from "@/hooks/useCoupons";
import { RedeemDialog, type RedeemTarget } from "@/components/coupons/RedeemDialog";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import {
  ActivityRow,
  BusinessPointCard,
  PointsHero,
  REWARDS_CARD,
  RewardsSkeleton,
  TierLadder,
} from "@/components/rewards/RewardsParts";

// "My Rewards" (web version of app/(tabs)/rewards/index.tsx): total points and tier, the tier ladder,
// points per business and recent activity. A business account has no rewards tab in the app (it shows
// Analytics there), so it is sent to its dashboard.
// Each business card has a Redeem button (pop-up with that business's rewards); the Coupons button opens /rewards/coupons.
export function RewardsView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const r = useRewards(Boolean(user) && !isBusiness);
  const coupons = useCoupons(Boolean(user) && !isBusiness);
  // The business whose rewards are being redeemed (null = pop-up closed).
  const [redeemTarget, setRedeemTarget] = useState<RedeemTarget | null>(null);

  // Business accounts see their dashboard where the app shows rewards.
  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  if (authLoading || !user || isBusiness) {
    return (
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:px-6 md:py-8">
        <RewardsSkeleton />
      </main>
    );
  }

  const total = r.summary?.total ?? r.tier?.netBalance ?? 0;
  const breakdown = r.summary?.breakdown ?? [];
  const firstLoad = r.summaryLoading && r.tierLoading && r.historyLoading;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      {/* Title bar: page name, points pill, and a note where the Coupons button is in the app. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">My Rewards</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/rewards/coupons"
            className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-brand-dark/40 px-4 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <Ticket size={16} aria-hidden />
            Coupons
            {coupons.activeCount > 0 ? (
              <span
                aria-label={`${coupons.activeCount} active`}
                className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-white"
              >
                {coupons.activeCount}
              </span>
            ) : null}
          </Link>
          <span className="flex min-h-11 items-center gap-1.5 rounded-full bg-light-green px-4 text-[14px] font-bold text-brand-dark">
            <Zap size={14} aria-hidden />
            {total.toLocaleString()} pts
          </span>
        </div>
      </div>

      {firstLoad ? (
        <RewardsSkeleton />
      ) : (
        <>
          {/* Summary at the top. */}
          {r.summaryError && r.tierError ? (
            <SectionError message={r.summaryError} onRetry={() => { r.retrySummary(); r.retryTier(); }} />
          ) : (
            <PointsHero
              total={total}
              tier={r.tier?.tier ?? null}
              nextTier={r.tier?.nextTier ?? null}
              pointsToNext={r.tier?.pointsToNextTier ?? null}
              progressPercent={r.tier?.progressPercent ?? 0}
            />
          )}

          {/* Tier ladder. */}
          {r.tierError && r.summaryError ? null : r.tierError ? (
            <SectionError message={r.tierError} onRetry={r.retryTier} />
          ) : r.tier && r.tier.tiers.length > 0 ? (
            <TierLadder tiers={r.tier.tiers} currentTierName={r.tier.tier?.tier_name ?? ""} />
          ) : null}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
            {/* Points per business. */}
            <section className="flex min-w-0 flex-col gap-3 lg:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-foreground">Per business</h2>
                {r.summary ? (
                  <span className="rounded-lg bg-[#E8E6EF] px-2.5 py-1 text-[12px] font-semibold text-brand-dark">
                    {breakdown.length} {breakdown.length === 1 ? "business" : "businesses"}
                  </span>
                ) : null}
              </div>
              {r.summaryLoading ? (
                <div role="status" aria-label="Loading your businesses" className="flex animate-pulse flex-col gap-3">
                  {[0, 1].map((i) => <div key={i} className="h-20 rounded-[20px] bg-input-fill" />)}
                </div>
              ) : r.summaryError ? (
                <SectionError message={r.summaryError} onRetry={r.retrySummary} />
              ) : breakdown.length === 0 ? (
                <EmptyBox
                  icon={<Building2 size={32} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
                  title="No points yet"
                  hint="Subscribe to a business to start earning points with it."
                />
              ) : (
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-1">
                  {breakdown.map((biz) => (
                    <BusinessPointCard
                      key={biz.businessId}
                      biz={biz}
                      onRedeem={() => setRedeemTarget({ businessId: biz.businessId, businessName: biz.businessName, points: biz.points })}
                    />
                  ))}
                </ul>
              )}
            </section>

            {/* Recent activity. */}
            <section className="flex min-w-0 flex-col gap-3 lg:col-span-2">
              <h2 className="flex items-center gap-1.5 text-[18px] font-bold text-foreground">
                <ArrowUpRight size={18} className="text-brand-dark" aria-hidden />
                Recent activity
              </h2>
              {r.historyLoading ? (
                <div role="status" aria-label="Loading your activity" className="h-48 animate-pulse rounded-[20px] bg-input-fill" />
              ) : r.historyError ? (
                <SectionError message={r.historyError} onRetry={r.retryHistory} />
              ) : r.history.length === 0 ? (
                <EmptyBox title="No activity yet" hint="Points you earn and spend will show up here." />
              ) : (
                <ul className={`${REWARDS_CARD} divide-y divide-hairline overflow-hidden`}>
                  {r.history.map((event) => (
                    <ActivityRow key={event.id} event={event} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <RedeemDialog target={redeemTarget} onClose={() => setRedeemTarget(null)} />
    </main>
  );
}
