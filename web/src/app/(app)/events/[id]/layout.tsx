import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/RequireAuth";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Event",
  // Signed-in page: nothing here for search engines.
  robots: { index: false, follow: false },
};

// Frame for an event page: signed-in visitors only (as in the app), with the small site header.
// The Suspense is needed because the page address is only known at request time (RequireAuth reads it).
export default function EventLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RequireAuth>
        <SiteHeader />
        {children}
      </RequireAuth>
    </Suspense>
  );
}
