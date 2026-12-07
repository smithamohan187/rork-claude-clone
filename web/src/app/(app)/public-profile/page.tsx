import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicProfileView } from "@/components/profile/PublicProfileView";

export const metadata: Metadata = { title: "Profile" };

export const instant = false;

// Another person's profile, opened as /public-profile?profileId=... (web version of app/public-profile.tsx).
// The Suspense is needed because the address is only known in the browser.
export default function PublicProfilePage() {
  return (
    <Suspense fallback={null}>
      <PublicProfileView />
    </Suspense>
  );
}
