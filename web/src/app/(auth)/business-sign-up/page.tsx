import type { Metadata } from "next";
import { BusinessSignUpForm } from "@/components/auth/BusinessSignUpForm";

export const metadata: Metadata = {
  title: "Set up your business",
  description: "Create a TouchPoints business account.",
};

// Web version of app/(auth)/business-sign-up.tsx.
export default function BusinessSignUpPage() {
  return <BusinessSignUpForm />;
}
