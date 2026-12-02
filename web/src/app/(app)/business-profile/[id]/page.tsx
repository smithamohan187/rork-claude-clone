import { Suspense } from "react";
import { BusinessProfileView } from "@/components/business-profile/BusinessProfileView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Business profile page (web version of app/business-profile/[id].tsx). The layout makes sure the
// visitor is signed in; the business itself is loaded in the browser after that.
export default function BusinessProfilePage({ params }: PageProps<"/business-profile/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <ProfileLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the business id from the address and hands it to the page.
async function ProfileLoader({ params }: { params: PageProps<"/business-profile/[id]">["params"] }) {
  const { id } = await params;
  return <BusinessProfileView id={id} />;
}
