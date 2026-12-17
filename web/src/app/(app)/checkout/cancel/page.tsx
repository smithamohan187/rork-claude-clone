import type { Metadata } from "next";
import { CheckoutCancelView } from "@/components/billing/CheckoutResultViews";

export const metadata: Metadata = { title: "Checkout cancelled" };
export const instant = false;

// Where Stripe sends the owner if they back out (web version of app/checkout-cancel.tsx).
export default function CheckoutCancelPage() {
  return <CheckoutCancelView />;
}
