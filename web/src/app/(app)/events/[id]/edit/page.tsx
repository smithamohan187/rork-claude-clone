import type { Metadata } from "next";
import { Suspense } from "react";
import { EventForm } from "@/components/events/EventForm";

export const metadata: Metadata = { title: "Edit Event" };
export const instant = false;

// Change one of your events (web version of app/edit-event/[id].tsx). Business accounts only.
export default function EditEventPage({ params }: PageProps<"/events/[id]/edit">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <EditEventLoader params={params} />
    </Suspense>
  );
}

async function EditEventLoader({ params }: { params: PageProps<"/events/[id]/edit">["params"] }) {
  const { id } = await params;
  return <EventForm mode="edit" eventId={id} />;
}
