import type { Metadata } from "next";
import { RewardConfigView } from "@/components/rewards/RewardConfigView";

export const metadata: Metadata = { title: "Reward Configuration" };
export const instant = false;

// Points rates and the prize catalog (web version of app/reward-configuration.tsx). Business accounts only.
export default function RewardConfigurationPage() {
  return <RewardConfigView />;
}
