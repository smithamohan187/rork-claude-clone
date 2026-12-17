import type { Metadata } from "next";
import { OfferForm } from "@/components/offers/OfferForm";

export const metadata: Metadata = { title: "Create Offer" };
export const instant = false;

// Write a new offer (web version of the Offer tab of app/create-post.tsx). Business accounts only.
export default function NewOfferPage() {
  return <OfferForm mode="create" />;
}
