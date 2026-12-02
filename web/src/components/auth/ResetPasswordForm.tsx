"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailCheck, TriangleAlert } from "lucide-react";
import { EMAIL_PATTERN } from "@/lib/authRules";
import { useResetPassword } from "@/hooks/useResetPassword";
import { AUTH_TEXT_LINK, AuthChecking, AuthSubmitButton, PasswordToggle } from "./AuthControls";
import { AuthField } from "./AuthField";
import { AuthShell } from "./AuthShell";
import { FormError, SplitHeading } from "./FormParts";

// Dark-green pill that acts as a link (used for "Back to Login" and "Request a code").
const PILL_LINK =
  "flex h-[52px] w-full items-center justify-center rounded-full bg-brand-dark text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 md:h-12";

// Placeholder card shown while the address is being read.
export function ResetPasswordFallback() {
  return (
    <AuthShell layout="wide">
      <AuthChecking />
    </AuthShell>
  );
}

// Reads the email from the address (?email=...), the same way the app reads its route params.
// A missing or odd-looking email counts as "no email".
export function ResetPasswordFromAddress() {
  const value = useSearchParams().get("email")?.trim().toLowerCase() ?? "";
  return <ResetPasswordForm email={EMAIL_PATTERN.test(value) ? value : ""} />;
}

// The "Check Your Email" card, step 2: enter the emailed code and choose a new password.
// Web version of app/password-reset-sent.tsx.
function ResetPasswordForm({ email }: { email: string }) {
  // Without an email we cannot ask the backend anything, so send the visitor back to step 1.
  if (!email) {
    return (
      <AuthShell layout="split">
        <SplitHeading
          title="Start again"
          subtitle="We need your email address before we can check a code."
          icon={<TriangleAlert size={26} />}
        />
        <div className="md:flex md:min-h-[440px] md:flex-col md:justify-center md:p-10 lg:p-12">
          <p className="mb-6 text-sm leading-5 text-muted-foreground">
            This page was opened without an email address. Enter your email again and we&apos;ll send you
            a new code.
          </p>
          <Link href="/forgot-password" replace className={PILL_LINK}>
            Request a code
          </Link>
          <p className="pt-4 text-center text-sm">
            <Link href="/sign-in" replace className={`font-semibold ${AUTH_TEXT_LINK}`}>
              Back to Login
            </Link>
          </p>
        </div>
      </AuthShell>
    );
  }
  return <ResetPasswordCard email={email} />;
}

// The real card, used once we know which email the code was sent to.
function ResetPasswordCard({ email }: { email: string }) {
  const {
    codeField,
    passwordField,
    confirmField,
    codeError,
    passwordError,
    confirmError,
    submitError,
    notice,
    done,
    isSaving,
    isResending,
    secondsLeft,
    showPassword,
    togglePassword,
    onSubmit,
    onResend,
  } = useResetPassword(email);

  const canResend = secondsLeft <= 0 && !isResending;

  if (done) {
    return (
      <AuthShell layout="split">
        <SplitHeading
          title="Password Updated"
          subtitle="You can now log in with your new password. You've been signed out on all devices."
          icon={<CheckCircle2 size={26} />}
        />
        <div className="md:flex md:min-h-[440px] md:flex-col md:justify-center md:p-10 lg:p-12">
          <p role="status" className="mb-6 text-sm leading-5 text-muted-foreground">
            Taking you to the login page in a moment…
          </p>
          <Link href="/sign-in" replace className={PILL_LINK}>
            Back to Login
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell layout="split">
      <SplitHeading
        title="Check Your Email"
        icon={<MailCheck size={26} />}
        subtitle={
          <>
            If an account exists for <strong className="font-bold text-foreground md:text-white">{email}</strong>,
            we&apos;ve sent it a 6-digit code. The code expires in 10 minutes.
          </>
        }
      />

      <div className="md:flex md:min-h-[440px] md:flex-col md:justify-center md:p-10 lg:p-12">
        <form method="post" onSubmit={onSubmit} noValidate>
          <AuthField
            id="code"
            label="6-digit code"
            placeholder="000000"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoCorrect="off"
            spellCheck={false}
            error={codeError}
            {...codeField}
          />
          <AuthField
            id="new-password"
            label="New password"
            placeholder="Create a new password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            error={passwordError}
            trailing={<PasswordToggle shown={showPassword} onToggle={togglePassword} />}
            {...passwordField}
          />
          <AuthField
            id="confirm-password"
            label="Confirm new password"
            placeholder="Re-enter the new password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            error={confirmError}
            {...confirmField}
          />

          <FormError message={submitError} />
          <p role="status" className="mb-3.5 text-center text-[13px] text-brand-dark empty:hidden">
            {notice}
          </p>

          <AuthSubmitButton busy={isSaving} busyLabel="Saving…" showBusyLabel>
            Reset Password
          </AuthSubmitButton>
        </form>

        <button
          type="button"
          onClick={onResend}
          disabled={!canResend}
          className="mt-3 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-full border-2 border-brand-dark bg-white text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:border-hairline disabled:bg-input-fill disabled:text-muted-foreground disabled:hover:bg-input-fill md:h-11"
        >
          {isResending ? "Sending…" : secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend Code"}
        </button>

        <p className="pt-4 text-center text-sm">
          <Link href="/sign-in" replace className={`font-semibold ${AUTH_TEXT_LINK}`}>
            Back to Login
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
