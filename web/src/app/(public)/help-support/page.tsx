import type { Metadata } from "next";
import { HelpSupport } from "@/components/public/HelpSupport";

export const metadata: Metadata = {
  title: "Help & Support",
  description: "Answers to common questions about earning and redeeming points, plus ways to contact the TouchPoint support team.",
  robots: { index: true, follow: true },
};

// Public help page, no sign-in needed. The interactive part (search and answers) is in HelpSupport.
export default function HelpSupportPage() {
  return <HelpSupport />;
}
