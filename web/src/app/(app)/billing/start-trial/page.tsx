import type { Metadata } from "next";
import { StartTrialView } from "@/components/billing/BillingViews";

export const metadata: Metadata = { title: "Start your Stripe trial" };
export const instant = false;

// The dashboard checklist's "Start your Stripe trial" (web version of app/business-start-trial.tsx).
export default function StartTrialPage() {
  return <StartTrialView />;
}
