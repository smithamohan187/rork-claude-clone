import type { Metadata } from "next";
import { AnalyticsView } from "@/components/analytics/AnalyticsView";

export const metadata: Metadata = { title: "Analytics" };
export const instant = false;

// Growth numbers and charts (web version of app/business-analytics.tsx). Business accounts only.
export default function AnalyticsPage() {
  return <AnalyticsView />;
}
