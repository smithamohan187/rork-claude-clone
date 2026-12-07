import type { Metadata } from "next";
import { FeedView } from "@/components/feed/FeedView";

export const metadata: Metadata = {
  title: "My Feed",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Home feed (web version of app/(tabs)/feed/index.tsx). Business accounts are sent to /dashboard.
export default function FeedPage() {
  return <FeedView />;
}
