import type { Metadata } from "next";
import { ScanCouponView } from "@/components/coupons/ScanCouponView";

export const metadata: Metadata = { title: "Scan Coupon" };
export const instant = false;

// Redeem a customer's coupon by typing its code (web version of app/scan-coupon.tsx). Business accounts only.
export default function ScanCouponPage() {
  return <ScanCouponView />;
}
