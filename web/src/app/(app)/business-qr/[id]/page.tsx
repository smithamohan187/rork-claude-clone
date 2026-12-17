import { Suspense } from "react";
import { BusinessQrView } from "@/components/business/BusinessQrView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// A business's "scan to subscribe" QR code (web version of app/business-qr/[id].tsx). The id is a
// business id, or "me" for the signed-in business. The layout makes sure the visitor is signed in.
export default function BusinessQrPage({ params }: PageProps<"/business-qr/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <QrLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the business id from the address and hands it to the page.
async function QrLoader({ params }: { params: PageProps<"/business-qr/[id]">["params"] }) {
  const { id } = await params;
  return <BusinessQrView idParam={id} />;
}
