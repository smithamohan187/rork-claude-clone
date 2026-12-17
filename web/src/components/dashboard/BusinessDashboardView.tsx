"use client";

import Link from "next/link";
import {
  Calendar,
  Eye,
  Gift,
  Heart,
  MessageCircle,
  MessageSquare,
  PlusCircle,
  QrCode,
  Tag,
  Ticket,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { useBusinessDashboard } from "@/hooks/useBusinessDashboard";
import { useUnreadMessagesCount } from "@/hooks/useConversations";
import { useNow } from "@/hooks/useNow";
import { useAuth } from "@/hooks/useAuth";
import { Avatar } from "@/components/detail/Avatar";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";
import { SuccessNotice } from "@/components/auth/FormParts";
import { SetupChecklist } from "./SetupChecklist";
import { isOwnerPageReady } from "@/lib/ownerPages";
import { dayAndTime, timeAgo } from "@/lib/relativeTime";
import type { ActivityType } from "@/lib/api/services/dashboardFeed.service";

const ACTIVITY: Record<ActivityType, { color: string; icon: LucideIcon }> = {
  subscriber: { color: "#22C55E", icon: UserPlus },
  redemption: { color: "#E5A100", icon: Gift },
  like: { color: "#EF4444", icon: Heart },
  comment: { color: "#3B82F6", icon: MessageCircle },
  referral: { color: "#1A5C35", icon: UserPlus },
};

const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const LOAD_MORE =
  "mt-2 min-h-11 w-full cursor-pointer rounded-full text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-60";

function greeting(hour: number): string {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// One quick-action tile: a link, or "Coming soon" while its page is not on the website.
function Action({ href, label, icon: Icon, badge }: { href: string; label: string; icon: LucideIcon; badge?: number }) {
  const ready = isOwnerPageReady(href);
  const inner = (
    <>
      <span aria-hidden className="relative flex size-11 items-center justify-center rounded-full bg-light-green text-brand-dark">
        <Icon size={20} />
        {badge ? <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-white">{badge > 99 ? "99+" : badge}</span> : null}
      </span>
      <span className="text-[13px] font-semibold">{label}</span>
      {!ready ? <span className="rounded-full bg-input-fill px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">Coming soon</span> : null}
    </>
  );
  const base = "flex min-h-[112px] flex-col items-center justify-center gap-1.5 rounded-2xl bg-white px-2 py-3 text-center ring-1 ring-hairline";
  return ready ? (
    <Link href={href} aria-label={badge ? `${label}, ${badge} unread` : label} className={`${base} cursor-pointer outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40`}>
      {inner}
    </Link>
  ) : (
    <div aria-disabled="true" className={`${base} opacity-70`}>
      {inner}
    </div>
  );
}

// The business owner's home page (web version of components/BusinessDashboard.tsx): set-up checklist, the four
// numbers, quick actions, recent activity and redemptions. `toast` is a one-time welcome message.
export function BusinessDashboardView({ toast }: { toast: string | null }) {
  const { user } = useAuth();
  const d = useBusinessDashboard();
  const unreadMessages = useUnreadMessagesCount();
  const now = useNow(false);
  const name = d.businessName ?? user?.display_name ?? "your business";
  const s = d.summary;

  const stats: { label: string; value: number | undefined; icon: LucideIcon; color: string; bg: string }[] = [
    { label: "Total Subscribers", value: s?.subscriber_count, icon: Users, color: "#1A5C35", bg: "#E6F7EC" },
    { label: "Active Offers", value: s?.active_offer_count, icon: Tag, color: "#E5A100", bg: "#FFF8E7" },
    { label: "Upcoming Events", value: s?.upcoming_event_count, icon: Calendar, color: "#7C3AED", bg: "#F5F3FF" },
    { label: "Redeemed", value: s?.total_redemption_count, icon: Ticket, color: "#EF4444", bg: "#FEF2F2" },
  ];

  // Today's redemptions, counted from the redemptions loaded so far (like the app).
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const today = d.redemptions.items.filter((r) => new Date(r.redeemedAt).getTime() >= startOfDay.getTime());
  const todayPoints = today.reduce((sum, r) => sum + (r.pointsCost ?? 0), 0);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <SuccessNotice message={toast} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[14px] text-muted-foreground">{greeting(new Date(now).getHours())}</p>
          <h1 className="text-[26px] leading-8 font-bold tracking-[-0.5px] [overflow-wrap:anywhere] md:text-[30px]">{name}</h1>
          <p className="text-[13px] text-muted-foreground">Here&apos;s your business overview</p>
        </div>
        {d.businessId ? (
          <Link
            href={`/business-profile/${d.businessId}`}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 bg-white px-5 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <Eye size={16} aria-hidden /> View My Business
          </Link>
        ) : null}
      </header>

      {d.summaryError ? <SectionError message={d.summaryError} onRetry={d.retrySummary} /> : null}
      {s ? <SetupChecklist summary={s} unlocked={d.unlocked} /> : null}

      <section aria-label="Your numbers">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((st) => (
            <div key={st.label} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
              <span aria-hidden style={{ backgroundColor: st.bg, color: st.color }} className="flex size-11 shrink-0 items-center justify-center rounded-full">
                <st.icon size={20} />
              </span>
              <div className="min-w-0">
                <dd className="text-[24px] leading-7 font-bold">{st.value === undefined ? "…" : st.value.toLocaleString()}</dd>
                <dt className="text-[12px] text-muted-foreground">{st.label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="actions-heading">
        <h2 id="actions-heading" className="mb-3 text-[18px] font-bold">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Action href="/business/content" label="Add Content" icon={PlusCircle} />
          <Action href="/business/members" label="Members" icon={UsersRound} />
          <Action href="/messages" label="Messages" icon={MessageSquare} badge={unreadMessages} />
          <Action href="/invite-customers" label="Invite Customers" icon={UserPlus} />
          <Action href="/business-qr/me" label="My QR Code" icon={QrCode} />
          <Action href="/scan-coupon" label="Scan Coupon" icon={Ticket} />
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="activity-heading" className={CARD}>
          <h2 id="activity-heading" className="mb-3 text-[18px] font-bold">Recent Activity</h2>
          {d.activity.errorMessage && d.activity.items.length === 0 ? (
            <SectionError message={d.activity.errorMessage} onRetry={d.activity.retry} />
          ) : d.activity.isLoading ? (
            <SectionLoading label="Loading activity" />
          ) : d.activity.items.length === 0 ? (
            <EmptyBox title="No recent activity yet" hint="New subscribers, likes, comments and redemptions show up here." />
          ) : (
            <>
              <ul className="divide-y divide-hairline">
                {d.activity.items.map((item) => {
                  const cfg = ACTIVITY[item.type] ?? ACTIVITY.subscriber;
                  return (
                    <li key={`${item.type}-${item.referenceId}`} className="flex items-start gap-3 py-3">
                      <Avatar name={item.actorName || "Someone"} url={item.actorAvatar} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-start gap-1.5 text-[14px] leading-5">
                          <cfg.icon size={14} className="mt-[3px] shrink-0" style={{ color: cfg.color }} aria-hidden />
                          <span className="min-w-0 [overflow-wrap:anywhere]">{item.message}</span>
                        </p>
                        <p className="text-[12px] text-muted-foreground">{timeAgo(item.timestamp, now)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {d.activity.hasMore ? (
                <button type="button" onClick={d.activity.loadMore} disabled={d.activity.isLoadingMore} className={LOAD_MORE}>
                  {d.activity.isLoadingMore ? "Loading…" : "Load more"}
                </button>
              ) : null}
            </>
          )}
        </section>

        <section aria-labelledby="redemptions-heading" className={CARD}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="redemptions-heading" className="flex items-center gap-2 text-[18px] font-bold">
              <QrCode size={16} aria-hidden /> Redemptions
            </h2>
            {isOwnerPageReady("/scan-coupon") ? (
              <Link href="/scan-coupon" className="min-h-11 content-center text-[14px] font-semibold text-brand-dark hover:underline">Scan coupon</Link>
            ) : null}
          </div>
          <dl className="mb-3 grid grid-cols-2 divide-x divide-hairline rounded-xl bg-light-green py-3 text-center">
            <div>
              <dd className="text-[20px] font-bold">{today.length}</dd>
              <dt className="text-[12px] text-muted-foreground">Today&apos;s redemptions</dt>
            </div>
            <div>
              <dd className="text-[20px] font-bold">{todayPoints.toLocaleString()}</dd>
              <dt className="text-[12px] text-muted-foreground">Points redeemed today</dt>
            </div>
          </dl>
          {d.redemptions.errorMessage && d.redemptions.items.length === 0 ? (
            <SectionError message={d.redemptions.errorMessage} onRetry={d.redemptions.retry} />
          ) : d.redemptions.isLoading ? (
            <SectionLoading label="Loading redemptions" />
          ) : d.redemptions.items.length === 0 ? (
            <EmptyBox title="No redemptions yet" hint="When a customer redeems a reward, it appears here." />
          ) : (
            <>
              <ul className="divide-y divide-hairline">
                {d.redemptions.items.map((r) => (
                  <li key={r.referenceId} className="flex items-center gap-3 py-3">
                    <Avatar name={r.customerName || "Customer"} url={r.customerAvatar} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold">{r.customerName ?? "Customer"}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{r.rewardName}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      {r.pointsCost != null ? <p className="text-[13px] font-bold text-destructive">−{r.pointsCost} pts</p> : null}
                      <p className="text-[12px] text-muted-foreground">{dayAndTime(r.redeemedAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {d.redemptions.hasMore ? (
                <button type="button" onClick={d.redemptions.loadMore} disabled={d.redemptions.isLoadingMore} className={LOAD_MORE}>
                  {d.redemptions.isLoadingMore ? "Loading…" : "Load more"}
                </button>
              ) : null}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
