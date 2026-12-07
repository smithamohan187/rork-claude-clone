import { Suspense } from "react";
import { CouponDetailView } from "@/components/coupons/CouponDetailView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// One coupon (web version of app/coupon/[id].tsx). The layout makes sure the visitor is signed in;
// the coupon itself is loaded in the browser after that.
export default function CouponPage({ params }: PageProps<"/coupon/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <CouponLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the coupon id from the address and hands it to the page.
async function CouponLoader({ params }: { params: PageProps<"/coupon/[id]">["params"] }) {
  const { id } = await params;
  return <CouponDetailView id={id} />;
}
