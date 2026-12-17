import type { Metadata } from "next";
import { BusinessInviteEmailView } from "@/components/invites/BusinessInviteEmailView";

export const metadata: Metadata = { title: "Invite via Email" };
export const instant = false;

// Invite one or more businesses by email (web version of app/business-invite-email.tsx; SMS and WhatsApp are not on the web).
export default function BusinessInviteEmailPage() {
  return <BusinessInviteEmailView />;
}
