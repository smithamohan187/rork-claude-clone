import type { Metadata } from "next";
import { CouponsView } from "@/components/coupons/CouponsView";

export const metadata: Metadata = {
  title: "My Coupons",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// The customer's coupons (web version of app/(tabs)/rewards/coupons.tsx). Business accounts are sent to /dashboard.
export default function CouponsPage() {
  return <CouponsView />;
}
