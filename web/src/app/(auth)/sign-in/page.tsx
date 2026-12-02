import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your TouchPoints account.",
};

// Web version of app/(auth)/sign-in.tsx.
export default function SignInPage() {
  return <SignInForm />;
}
