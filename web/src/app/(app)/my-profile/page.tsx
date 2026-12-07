import type { Metadata } from "next";
import { EditProfileView } from "@/components/profile/EditProfileView";

export const metadata: Metadata = { title: "Edit Profile" };

export const instant = false;

// Edit your name, phone, bio, location, interests and photo (web version of app/my-profile.tsx).
export default function MyProfilePage() {
  return <EditProfileView />;
}
