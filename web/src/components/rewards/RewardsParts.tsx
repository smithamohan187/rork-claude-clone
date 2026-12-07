import Link from "next/link";
import { Check, Clock, Gift, Star, Tag, Ticket, UserPlus, Zap, type LucideIcon } from "lucide-react";
import { Avatar } from "@/components/detail/Avatar";
import { relativeDate } from "@/components/business-profile/format";
import { TierBadge, tierColor } from "@/components/rewards/TierBadge";
import type { PointsBreakdownItem, PointsHistoryItem, PointsHistoryType } from "@/lib/api/services/points.service";
import type { GlobalTierInfo } from "@/lib/api/services/rewardTier.service";

const CARD = "rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline";

// Icon and colour for each kind of points activity (same choices as the app).
const ACTIVITY: Record<PointsHistoryType, { icon: LucideIcon; color: string }> = {
  earn_welcome: { icon: Gift, color: "#00B246" },
  earn_referral: { icon: UserPlus, color: "#1A5C35" },
  earn_visit: { icon: Zap, color: "#0EA5E9" },
  earn_purchase: { icon: Tag, color: "#10B981" },
  earn_event: { icon: Star, color: "#EF4444" },
  redeem_reward: { icon: Ticket, color: "#7C3AED" },
  redemption_refund: { icon: Ticket, color: "#7C3AED" },
  expire: { icon: Clock, color: "#B0AEBC" },
  adjust: { icon: Zap, color: "#8E8E9A" },
};

// Big green card: total points, the current tier badge and the bar towards the next tier.
export function PointsHero({
  total,
  tier,
  nextTier,
  pointsToNext,
  progressPercent,
}: {
  total: number;
  tier: GlobalTierInfo | null;
  nextTier: GlobalTierInfo | null;
  pointsToNext: number | null;
  progressPercent: number;
}) {
  const percent = Math.max(0, Math.min(100, progressPercent));
  const barColor = nextTier ? tierColor(nextTier.tier_name) : "#FFD700";
  return (
    <section
      aria-label="Your points"
      className="relative overflow-hidden rounded-[20px] bg-brand-dark px-6 py-7 text-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] md:px-10 md:py-9"
    >
      <span aria-hidden className="absolute -right-8 -top-8 size-40 rounded-full bg-white/[0.06]" />
      <span aria-hidden className="absolute -bottom-6 -left-6 size-28 rounded-full bg-white/[0.04]" />
      <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-center gap-2 text-center lg:items-start lg:text-left">
          <p className="text-[13px] font-medium uppercase tracking-[1px] text-white/70">Total points</p>
          <p className="text-[48px] font-extrabold leading-none tracking-[-2px] md:text-[60px]">{total.toLocaleString()}</p>
          {tier ? (
            <div className="mt-2">
              <TierBadge tierName={tier.tier_name} size="large" showLabel />
            </div>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          {nextTier ? (
            <>
              <div
                role="progressbar"
                aria-label={`Progress to ${nextTier.tier_name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-2.5 w-full overflow-hidden rounded-full bg-white/15"
              >
                <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: barColor }} />
              </div>
              <p className="text-center text-[14px] font-semibold text-white/80 lg:text-left">
                {(pointsToNext ?? 0).toLocaleString()} pts to {nextTier.tier_name}
              </p>
            </>
          ) : tier ? (
            <p className="text-center text-[15px] font-semibold text-white/85 lg:text-left">
              You have reached the top tier. Well done!
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

// The ladder: one badge per tier with its name and the points needed. Reached tiers are in colour, the rest grey.
export function TierLadder({ tiers, currentTierName }: { tiers: GlobalTierInfo[]; currentTierName: string }) {
  const currentIdx = tiers.findIndex((t) => t.tier_name === currentTierName);
  return (
    <section className={`${CARD} p-5 md:p-6`}>
      <h2 className="mb-5 text-[18px] font-bold text-foreground">Tier progress</h2>
      <ol className="grid grid-cols-5">
        {tiers.map((tier, idx) => {
          const active = idx === currentIdx;
          const locked = currentIdx >= 0 && idx > currentIdx;
          const reached = idx < currentIdx;
          return (
            <li key={tier.id} className="relative flex min-w-0 flex-col items-center">
              {idx < tiers.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute left-1/2 top-3.5 h-[3px] w-full rounded-full md:top-[21px]"
                  style={{ backgroundColor: reached ? `${tierColor(tiers[idx + 1].tier_name)}99` : "#E8E6EF" }}
                />
              ) : null}
              <span className="relative hidden md:block">
                <TierBadge tierName={tier.tier_name} size="medium" locked={locked} />
              </span>
              <span className="relative md:hidden">
                <TierBadge tierName={tier.tier_name} size="small" locked={locked} />
              </span>
              <span
                className={`mt-2 max-w-full truncate text-[10px] font-semibold min-[400px]:text-[11px] md:text-[14px] ${active ? "font-bold" : "text-muted-foreground"}`}
                style={active ? { color: tierColor(tier.tier_name) } : undefined}
              >
                {tier.tier_name}
              </span>
              <span className="text-[11px] text-[#9E9E9E] md:text-[13px]">
                {tier.min_points.toLocaleString()}<span className="hidden min-[400px]:inline"> pts</span>
              </span>
              {active ? (
                <span className="mt-1.5 hidden items-center gap-1 rounded-full bg-light-green px-2.5 py-0.5 text-[12px] font-bold text-brand-dark md:inline-flex">
                  <Check size={12} aria-hidden /> You are here
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// One business and the points with it. "Redeem" opens the pop-up with that business's rewards.
export function BusinessPointCard({ biz, onRedeem }: { biz: PointsBreakdownItem; onRedeem: () => void }) {
  const progress = Math.min(biz.points / 1000, 1) * 100;
  return (
    <li className={`${CARD} flex items-center gap-3 p-4`}>
      <Avatar name={biz.businessName} url={biz.logoUrl} size={48} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Link
          href={`/business-profile/${biz.businessId}`}
          className="truncate rounded text-[15px] font-bold text-foreground outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          {biz.businessName}
        </Link>
        <div className="flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E8E6EF]">
            <div className="h-full rounded-full bg-brand-dark" style={{ width: `${progress}%` }} />
          </div>
          <span className="min-w-[56px] text-right text-[13px] font-bold text-foreground">{biz.points.toLocaleString()} pts</span>
        </div>
      </div>
      <button
        type="button"
        onClick={onRedeem}
        aria-label={`Redeem rewards at ${biz.businessName}`}
        className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-brand-dark px-4 text-[13px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
      >
        <Gift size={14} aria-hidden />
        Redeem
      </button>
    </li>
  );
}

// One line of the Recent activity list.
export function ActivityRow({ event }: { event: PointsHistoryItem }) {
  const { icon: Icon, color } = ACTIVITY[event.type] ?? { icon: Zap, color: "#1A5C35" };
  const positive = event.points > 0;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}1F`, color }}
      >
        <Icon size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-foreground">{event.title}</p>
        <p className="truncate text-[12px] text-muted-foreground">{event.description}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className={`text-[15px] font-extrabold ${positive ? "text-[#16A34A]" : "text-destructive"}`}>
          {positive ? "+" : ""}
          {event.points.toLocaleString()}
        </span>
        <span className="text-[11px] text-[#9E9E9E]">{relativeDate(event.timestamp)}</span>
      </div>
    </li>
  );
}

// Grey placeholder shaped like the page while it loads.
export function RewardsSkeleton() {
  return (
    <div role="status" aria-label="Loading your rewards" className="flex animate-pulse flex-col gap-6">
      <div className="h-52 rounded-[20px] bg-input-fill md:h-56" />
      <div className="h-40 rounded-[20px] bg-input-fill" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-3 lg:col-span-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-[20px] bg-input-fill" />
          ))}
        </div>
        <div className="h-72 rounded-[20px] bg-input-fill lg:col-span-2" />
      </div>
    </div>
  );
}

export { CARD as REWARDS_CARD };
