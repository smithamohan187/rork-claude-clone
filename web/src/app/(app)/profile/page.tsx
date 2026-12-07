import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = { title: "My Profile" };

// The content only shows once the visitor is known to be signed in (checked in the browser by the layout).
export const instant = false;

// The Profile tab (web version of app/(tabs)/profile/index.tsx): your details, points and the settings menu.
export default function ProfilePage() {
  return <ProfileView />;
}
