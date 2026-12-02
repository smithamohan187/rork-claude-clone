import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireAuth } from "@/components/RequireAuth";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Business",
  // Signed-in page: nothing here for search engines.
  robots: { index: false, follow: false },
};

// Frame for a business page: signed-in visitors only (as in the app), with the small site header.
// The full signed-in navigation comes later with the app shell. The Suspense is needed because the
// page address is only known at request time (RequireAuth reads it).
export default function BusinessProfileLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RequireAuth>
        <SiteHeader />
        {children}
      </RequireAuth>
    </Suspense>
  );
}
