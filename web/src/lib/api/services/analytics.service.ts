import { apiClient } from "../client";

// Business analytics (GET /analytics/summary; web version of api/services/analyticsService.ts).
export type AnalyticsPeriod = 7 | 30 | 90;

export interface AnalyticsMetric {
  value: number;
  changePct: number;
}

export interface AnalyticsSeriesPoint {
  date: string; // yyyy-mm-dd
  count: number;
}

export interface BusinessAnalytics {
  period: AnalyticsPeriod;
  summary: {
    new_subscribers: AnalyticsMetric;
    offers_shared: AnalyticsMetric;
    points_awarded: AnalyticsMetric;
    coupons_redeemed: AnalyticsMetric;
  };
  redemptionTrend: AnalyticsSeriesPoint[];
  subscriberGrowth: AnalyticsSeriesPoint[];
  pointsBreakdown: { label: string; value: number }[];
  topSharedOffers: { id: string; name: string; shares: number }[];
}

export async function fetchBusinessAnalytics(period: AnalyticsPeriod): Promise<BusinessAnalytics> {
  const result = await apiClient.get<BusinessAnalytics>("/analytics/summary", { query: { period } });
  if (!result.success || !result.data) throw new Error(result.error ?? "Failed to load analytics");
  const d = result.data;
  return {
    ...d,
    redemptionTrend: d.redemptionTrend ?? [],
    subscriberGrowth: d.subscriberGrowth ?? [],
    pointsBreakdown: d.pointsBreakdown ?? [],
    topSharedOffers: d.topSharedOffers ?? [],
  };
}

// The whole page as CSV (same layout as the app's export).
const csv = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export function buildAnalyticsCsv(a: BusinessAnalytics): string {
  const labels: Record<keyof BusinessAnalytics["summary"], string> = {
    new_subscribers: "New Subscribers",
    offers_shared: "Offers Shared",
    points_awarded: "Points Awarded",
    coupons_redeemed: "Coupons Redeemed",
  };
  const lines: string[] = [`Business Analytics - last ${a.period} days`, "", "Summary Metric,Value,Change %"];
  for (const k of Object.keys(labels) as (keyof typeof labels)[]) lines.push(`${csv(labels[k])},${a.summary[k].value},${a.summary[k].changePct.toFixed(1)}`);
  lines.push("", "Subscriber Growth", "Date,New Subscribers", ...a.subscriberGrowth.map((p) => `${p.date},${p.count}`));
  lines.push("", "Redemption Trend", "Date,Redemptions", ...a.redemptionTrend.map((p) => `${p.date},${p.count}`));
  lines.push("", "Points Breakdown", "Category,Points", ...a.pointsBreakdown.map((s) => `${csv(s.label)},${s.value}`));
  lines.push("", "Top Shared Offers", "Offer,Shares", ...a.topSharedOffers.map((o) => `${csv(o.name)},${o.shares}`));
  return lines.join("\n");
}
