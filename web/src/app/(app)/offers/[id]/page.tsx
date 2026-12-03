import { Suspense } from "react";
import { OfferDetailView } from "@/components/offers/OfferDetailView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Offer page (web version of app/view-offer.tsx). The layout makes sure the visitor is signed in;
// the offer itself is loaded in the browser after that.
export default function OfferPage({ params }: PageProps<"/offers/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <OfferLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the offer id from the address and hands it to the page.
async function OfferLoader({ params }: { params: PageProps<"/offers/[id]">["params"] }) {
  const { id } = await params;
  return <OfferDetailView id={id} />;
}
