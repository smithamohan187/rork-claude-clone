import type { Metadata } from "next";
import { ActiveSessionsView } from "@/components/settings/ActiveSessionsView";

export const metadata: Metadata = { title: "Active Sessions" };

export const instant = false;

// Devices signed in to your account (web version of app/active-sessions.tsx).
export default function Page() {
  return <ActiveSessionsView />;
}
