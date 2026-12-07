import type { Metadata } from "next";
import { ProfileView } from "@/components/profile/ProfileView";

export const metadata: Metadata = { title: "My Profile" };

export const instant = false;

// Web version of app/user-profile.tsx: the same screen as the Profile tab, opened as its own page (with a Back button).
export default function UserProfilePage() {
  return <ProfileView pushed />;
}
