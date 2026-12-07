import type { Metadata } from "next";
import { RewardsView } from "@/components/rewards/RewardsView";

export const metadata: Metadata = {
  title: "My Rewards",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Points, tiers and rewards (web version of app/(tabs)/rewards/index.tsx). Business accounts are sent to /dashboard.
export default function RewardsPage() {
  return <RewardsView />;
}
