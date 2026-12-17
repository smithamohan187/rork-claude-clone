import type { Metadata } from "next";
import { EventForm } from "@/components/events/EventForm";

export const metadata: Metadata = { title: "Create Event" };
export const instant = false;

// Write a new event (web version of the Event tab of app/create-post.tsx). Business accounts only.
export default function NewEventPage() {
  return <EventForm mode="create" />;
}
