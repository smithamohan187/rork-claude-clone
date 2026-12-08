import type { Metadata } from "next";
import { ChangePasswordView } from "@/components/settings/ChangePasswordView";

export const metadata: Metadata = { title: "Change Password" };

export const instant = false;

// Change your password (web version of app/change-password.tsx).
export default function Page() {
  return <ChangePasswordView />;
}
