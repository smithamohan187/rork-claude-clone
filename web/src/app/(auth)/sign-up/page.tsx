import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/SignUpForm";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your free TouchPoints account.",
};

// Web version of app/(auth)/sign-up.tsx.
export default function SignUpPage() {
  return <SignUpForm />;
}
