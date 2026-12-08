import type { Metadata } from "next";
import { PrivacySecurityView } from "@/components/settings/PrivacySecurityView";

export const metadata: Metadata = { title: "Privacy & Security" };

export const instant = false;

// Privacy & Security list (web version of app/privacy-security.tsx).
export default function Page() {
  return <PrivacySecurityView />;
}
