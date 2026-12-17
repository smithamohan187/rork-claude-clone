"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowUp, Download, Loader2, Printer, Share2, Coins, UserPlus, Ticket } from "lucide-react";
import { useBusinessAnalytics } from "@/hooks/useBusinessAnalytics";
import { buildAnalyticsCsv, type AnalyticsPeriod, type AnalyticsMetric } from "@/lib/api/services/analytics.service";
import { Donut, SeriesChart } from "@/components/analytics/Charts";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";

const PERIODS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
];
const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6 print:shadow-none";

function Change({ m, days }: { m: AnalyticsMetric; days: number }) {
  const up = m.changePct > 0;
  const down = m.changePct < 0;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <p className={`flex items-center gap-1 text-[12px] font-semibold ${up ? "text-[#15803D]" : down ? "text-[#B91C1C]" : "text-muted-foreground"}`}>
      {up || down ? <Icon size={12} aria-hidden /> : null}
      <span>{up ? "+" : ""}{m.changePct.toFixed(1)}%</span>
      <span className="font-normal text-muted-foreground">vs previous {days} days</span>
    </p>
  );
}

// "Analytics" (web version of app/business-analytics.tsx): headline numbers, two trend charts, the points breakdown
// and the most-shared offers for the last 7, 30 or 90 days.
export function AnalyticsView() {
  const router = useRouter();
  const [period, setPeriod] = useState<AnalyticsPeriod>(30);
  const a = useBusinessAnalytics(period);

  // Customers have no analytics.
  useEffect(() => {
    if (!a.authLoading && !a.isLoading && !a.isBusiness) router.replace("/feed");
  }, [a.authLoading, a.isLoading, a.isBusiness, router]);

  function download() {
    if (!a.data) return;
    const blob = new Blob([buildAnalyticsCsv(a.data)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `touchpoints-analytics-${period}-days.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const metrics = a.data
    ? [
        { key: "new_subscribers", label: "New Subscribers", icon: UserPlus, m: a.data.summary.new_subscribers },
        { key: "offers_shared", label: "Offers Shared", icon: Share2, m: a.data.summary.offers_shared },
        { key: "points_awarded", label: "Points Awarded", icon: Coins, m: a.data.summary.points_awarded },
        { key: "coupons_redeemed", label: "Coupons Redeemed", icon: Ticket, m: a.data.summary.coupons_redeemed },
      ]
    : [];

  let body;
  if (a.error) body = <SectionError message={a.error} onRetry={a.retry} />;
  else if (a.isLoading || !a.isBusiness || !a.data) body = <SectionLoading label="Loading analytics" />;
  else {
    const d = a.data;
    const breakdownTotal = d.pointsBreakdown.reduce((s, x) => s + x.value, 0);
    body = (
      <div className={`flex flex-col gap-6 ${a.isRefreshing ? "opacity-70" : ""}`} aria-busy={a.isRefreshing}>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((x) => (
            <li key={x.key} className={`${CARD} flex flex-col gap-1`}>
              <span className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground"><x.icon size={16} aria-hidden />{x.label}</span>
              <span className="text-[30px] leading-tight font-bold">{x.m.value.toLocaleString()}</span>
              <Change m={x.m} days={period} />
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className={CARD} aria-labelledby="an-growth">
            <h2 id="an-growth" className="text-[17px] font-bold">Subscriber Growth</h2>
            <p className="mb-3 text-[13px] text-muted-foreground">New subscribers per day</p>
            <SeriesChart points={d.subscriberGrowth} kind="bar" noun="new subscribers" label="Subscriber growth, new subscribers per day" />
          </section>
          <section className={CARD} aria-labelledby="an-redeem">
            <h2 id="an-redeem" className="text-[17px] font-bold">Redemption Trend</h2>
            <p className="mb-3 text-[13px] text-muted-foreground">Coupons redeemed per day</p>
            <SeriesChart points={d.redemptionTrend} kind="line" noun="redemptions" label="Redemption trend, coupons redeemed per day" />
          </section>
          <section className={CARD} aria-labelledby="an-points">
            <h2 id="an-points" className="text-[17px] font-bold">Points Breakdown</h2>
            <p className="mb-4 text-[13px] text-muted-foreground">How subscribers are earning</p>
            {breakdownTotal > 0 ? <Donut slices={d.pointsBreakdown.filter((s) => s.value > 0)} /> : <p className="rounded-xl bg-input-fill px-4 py-6 text-center text-[14px] text-muted-foreground">No points awarded in this period yet.</p>}
          </section>
          <section className={CARD} aria-labelledby="an-top">
            <h2 id="an-top" className="text-[17px] font-bold">Top Shared Offers</h2>
            <p className="mb-3 text-[13px] text-muted-foreground">Ranked by shares</p>
            {d.topSharedOffers.length === 0 ? (
              <p className="rounded-xl bg-input-fill px-4 py-6 text-center text-[14px] text-muted-foreground">No offer shares in this period yet.</p>
            ) : (
              <table className="w-full text-left text-[14px]">
                <thead className="text-[11px] tracking-wide text-muted-foreground uppercase"><tr><th className="py-2 pr-3">Offer</th><th className="py-2 text-right">Shares</th></tr></thead>
                <tbody>
                  {d.topSharedOffers.map((o) => (
                    <tr key={o.id} className="border-t border-hairline">
                      <td className="py-2.5 pr-3 break-words">{o.name}</td>
                      <td className="py-2.5 text-right font-semibold">{o.shares.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
        <p className="text-center text-[12px] text-muted-foreground">Data updates hourly</p>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/dashboard" aria-label="Back to your dashboard" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 print:hidden">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="mr-auto">
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Analytics</h1>
          <p className="text-[13px] text-muted-foreground">Track your growth · last {period} days</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div role="tablist" aria-label="Time range" className="flex gap-1 rounded-full bg-input-fill p-1">
            {PERIODS.map((p) => (
              <button key={p.value} type="button" role="tab" aria-selected={period === p.value} onClick={() => setPeriod(p.value)} className={`min-h-10 cursor-pointer rounded-full px-4 text-[14px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${period === p.value ? "bg-white text-brand-dark shadow" : "text-muted-foreground hover:text-foreground"}`}>
                {p.label}
              </button>
            ))}
          </div>
          <button type="button" disabled={!a.data} onClick={download} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50">
            <Download size={16} aria-hidden /> Export CSV
          </button>
          <button type="button" disabled={!a.data} onClick={() => window.print()} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50">
            {a.isRefreshing ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Printer size={16} aria-hidden />} Print / PDF
          </button>
        </div>
      </div>
      {body}
      {a.data && !a.error && a.data.summary.new_subscribers.value === 0 && a.data.summary.coupons_redeemed.value === 0 && a.data.summary.offers_shared.value === 0 && a.data.summary.points_awarded.value === 0 ? (
        <EmptyBox title="No activity in this period yet" hint="Numbers appear here as customers subscribe, share your offers and redeem rewards." />
      ) : null}
    </main>
  );
}
