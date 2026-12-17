import type { Metadata } from "next";
import { InviteFriendsView } from "@/components/referrals/InviteFriendsView";

export const metadata: Metadata = {
  title: "Invite Friends to TouchPoint",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Invite friends with a link, a code, or an email (web version of app/invite-friends/contacts.tsx, which
// reads phone contacts). Business accounts are sent to /dashboard.
export default function InviteFriendsPage() {
  return <InviteFriendsView />;
}
