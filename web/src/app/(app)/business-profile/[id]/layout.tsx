import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Business",
};

// Only sets the page title. Sign-in check and the navigation bar come from app/(app)/layout.tsx.
export default function BusinessProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
