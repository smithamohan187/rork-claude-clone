import type { Metadata } from "next";
import { Suspense } from "react";
import { OfferForm } from "@/components/offers/OfferForm";

export const metadata: Metadata = { title: "Edit Offer" };
export const instant = false;

// Change one of your offers (web version of app/edit-offer/[id].tsx). Business accounts only.
export default function EditOfferPage({ params }: PageProps<"/offers/[id]/edit">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <EditOfferLoader params={params} />
    </Suspense>
  );
}

async function EditOfferLoader({ params }: { params: PageProps<"/offers/[id]/edit">["params"] }) {
  const { id } = await params;
  return <OfferForm mode="edit" offerId={id} />;
}
