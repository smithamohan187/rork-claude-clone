import type { Metadata } from "next";
import { Suspense } from "react";
import { ContentView } from "@/components/business/ContentView";

export const metadata: Metadata = { title: "Content" };
export const instant = false;

// The business's posts, offers and events (web version of app/(tabs)/content.tsx). Business accounts only.
export default function ContentPage() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <ContentView />
    </Suspense>
  );
}
