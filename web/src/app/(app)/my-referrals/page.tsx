import type { Metadata } from "next";
import { MyReferralsView } from "@/components/referrals/MyReferralsView";

export const metadata: Metadata = {
  title: "My Referrals",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// People who joined through the customer's invite, or whose invite they joined through (web version of
// app/my-referrals.tsx). Business accounts are sent to /dashboard.
export default function MyReferralsPage() {
  return <MyReferralsView />;
}
