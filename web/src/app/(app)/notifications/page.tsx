import type { Metadata } from "next";
import { NotificationsView } from "@/components/notifications/NotificationsView";

export const metadata: Metadata = {
  title: "Notifications",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Notifications list (web version of app/(tabs)/feed/notifications.tsx).
export default function NotificationsPage() {
  return <NotificationsView />;
}
