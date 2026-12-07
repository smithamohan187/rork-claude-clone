import type { Metadata } from "next";
import { SavedView } from "@/components/saved/SavedView";

export const metadata: Metadata = {
  title: "Bookmarks",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// The customer's bookmarks (web version of app/saved-activity.tsx). Business accounts are sent to /dashboard.
export default function SavedPage() {
  return <SavedView />;
}
