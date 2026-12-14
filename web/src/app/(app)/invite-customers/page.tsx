import type { Metadata } from "next";
import { InviteCustomersView } from "@/components/invites/InviteCustomersView";

export const metadata: Metadata = {
  title: "Invite Customers",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// A business invites customers to subscribe (web version of app/invite-customers.tsx).
export default function InviteCustomersPage() {
  return <InviteCustomersView />;
}
