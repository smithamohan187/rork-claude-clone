import type { Metadata } from "next";
import { MembersView } from "@/components/business/MembersView";

export const metadata: Metadata = { title: "Members" };
export const instant = false;

// The business's subscribers (web version of app/business-members.tsx). Business accounts only.
export default function MembersPage() {
  return <MembersView />;
}
