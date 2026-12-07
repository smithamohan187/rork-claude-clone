import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/RequireAuth";
import { SiteFooter } from "@/components/public/SiteFooter";

export const metadata: Metadata = {
  // Signed-in pages: nothing here for search engines.
  robots: { index: false, follow: false },
};

// Frame for every signed-in page (web version of app/(tabs)/_layout.tsx): signed-in visitors only,
// with the top navigation bar. Signed-out visitors are sent to /sign-in and brought back afterwards.
// The Suspense is needed because the page address is only known at request time (RequireAuth reads it).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <RequireAuth>
        <AppHeader />
        {children}
        <SiteFooter />
      </RequireAuth>
    </Suspense>
  );
}
