"use client";

import Link from "next/link";
import { ArrowRight, KeyRound, Mail } from "lucide-react";
import { useForgotPassword } from "@/hooks/useForgotPassword";
import { AUTH_TEXT_LINK, AuthSubmitButton } from "./AuthControls";
import { AuthField } from "./AuthField";
import { AuthShell } from "./AuthShell";
import { FormError, SplitHeading } from "./FormParts";

// The "Forgot Password" card, step 1: enter the email to get a 6-digit code.
// Web version of app/forgot-password.tsx.
export function ForgotPasswordForm() {
  const { emailField, emailError, submitError, isSubmitting, onSubmit } = useForgotPassword();

  return (
    <AuthShell layout="split">
      <SplitHeading
        title="Reset Password"
        subtitle="We'll help you get back in"
        icon={<KeyRound size={26} />}
      />

      <div className="md:flex md:min-h-[440px] md:flex-col md:justify-center md:p-10 lg:p-12">
        <h2 className="text-[22px] font-bold tracking-[-0.3px]">Forgot Password</h2>
        <p className="mt-2 mb-6 text-sm leading-5 text-muted-foreground">
          Enter your registered email. We&apos;ll send you a 6-digit code.
        </p>

        <form method="post" onSubmit={onSubmit} noValidate>
          <AuthField
            id="email"
            label="Email Address"
            placeholder="you@example.com"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            error={emailError}
            leading={<Mail aria-hidden size={18} className="ml-4 shrink-0 text-placeholder" />}
            {...emailField}
          />

          {/* Server problems (e.g. email sending not set up) show here, in plain words. */}
          <FormError message={submitError} />

          <AuthSubmitButton busy={isSubmitting} busyLabel="Sending code…" showBusyLabel>
            Send Code
            <ArrowRight aria-hidden size={18} />
          </AuthSubmitButton>
        </form>

        <p className="pt-4 text-center text-sm text-muted-foreground">
          Remembered it?{" "}
          <Link href="/sign-in" replace className={`font-semibold ${AUTH_TEXT_LINK}`}>
            Back to Login
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
