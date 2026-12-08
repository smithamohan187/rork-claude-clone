import type { Metadata } from "next";
import { SubscribedView } from "@/components/subscriptions/SubscribedView";

export const metadata: Metadata = {
  title: "My Subscriptions",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// The customer's subscribed businesses (web version of app/subscribed-businesses.tsx). Business accounts are sent to /dashboard.
export default function SubscribedBusinessesPage() {
  return <SubscribedView />;
}
