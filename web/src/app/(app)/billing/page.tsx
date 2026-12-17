import type { Metadata } from "next";
import { BillingSettingsView } from "@/components/billing/BillingViews";

export const metadata: Metadata = { title: "Plan & Billing" };
export const instant = false;

// Current plan, cancel, or renew (web version of app/billing-settings.tsx).
export default function BillingPage() {
  return <BillingSettingsView />;
}
