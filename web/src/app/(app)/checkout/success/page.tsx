import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutSuccessView } from "@/components/billing/CheckoutResultViews";

export const metadata: Metadata = { title: "Finishing setup" };
export const instant = false;

// Where Stripe sends the owner after paying (web version of app/checkout-success.tsx).
export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutSuccessView />
    </Suspense>
  );
}
