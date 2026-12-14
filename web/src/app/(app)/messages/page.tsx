import type { Metadata } from "next";
import { Suspense } from "react";
import { MessagesView } from "@/components/chat/MessagesView";

export const metadata: Metadata = {
  title: "Messages",
};

// The content only shows once the visitor is known to be signed in (checked in the browser by
// the layout), so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Chat with businesses and friends (web version of app/(tabs)/messages and app/chat-detail).
// The Suspense is needed because the open chat is read from the address.
export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesView />
    </Suspense>
  );
}
