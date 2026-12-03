import { Suspense } from "react";
import { EventDetailView } from "@/components/events/EventDetailView";

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Event page (web version of app/view-event.tsx). The layout makes sure the visitor is signed in;
// the event itself is loaded in the browser after that.
export default function EventPage({ params }: PageProps<"/events/[id]">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<main className="flex-1" />}>
        <EventLoader params={params} />
      </Suspense>
    </div>
  );
}

// Reads the event id from the address and hands it to the page.
async function EventLoader({ params }: { params: PageProps<"/events/[id]">["params"] }) {
  const { id } = await params;
  return <EventDetailView id={id} />;
}
