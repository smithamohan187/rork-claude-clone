import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordFallback, ResetPasswordFromAddress } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Enter your code",
  description: "Enter the 6-digit code from your email and choose a new TouchPoints password.",
  robots: { index: false },
};

// Web version of app/password-reset-sent.tsx. The email arrives in the address (?email=...),
// which is read in the browser, so the card sits inside Suspense.
export default function PasswordResetSentPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordFromAddress />
    </Suspense>
  );
}
