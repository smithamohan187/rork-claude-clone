import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Get a 6-digit code by email to reset your TouchPoints password.",
};

// Web version of app/forgot-password.tsx.
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
