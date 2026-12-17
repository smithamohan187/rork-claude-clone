import type { Metadata } from "next";
import { BusinessProfileForm } from "@/components/business/BusinessProfileForm";

export const metadata: Metadata = {
  title: "Finish your business profile",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// The dashboard checklist's "Complete your profile" (web version of app/business-complete-profile.tsx).
export default function BusinessCompleteProfilePage() {
  return <BusinessProfileForm mode="complete" />;
}
