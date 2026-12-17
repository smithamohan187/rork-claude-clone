"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useSignIn } from "@/hooks/useSignIn";
import { AUTH_TEXT_LINK, AuthChecking, AuthSubmitButton, PasswordToggle } from "./AuthControls";
import { AuthField } from "./AuthField";
import { AuthShell } from "./AuthShell";
import { InviteNotice } from "./InviteNotice";
import { SplitHeading } from "./FormParts";

// The sign-in card — web version of app/(auth)/sign-in.tsx.
export function SignInForm() {
  const {
    identifierField,
    passwordField,
    identifierError,
    passwordError,
    submitError,
    isSubmitting,
    showPassword,
    togglePassword,
    showForm,
    onSubmit,
  } = useSignIn();

  return (
    <AuthShell layout="split">
      <SplitHeading title="Welcome back" subtitle="Sign in to continue" />

      <div className="md:flex md:min-h-[440px] md:flex-col md:justify-center md:p-10 lg:p-12">
        <InviteNotice page="sign-in" />
        {!showForm ? (
          <AuthChecking />
        ) : (
          <>
            {/* method="post" keeps the password out of the address bar if the page's script is not ready. */}
            <form method="post" onSubmit={onSubmit} noValidate>
              <AuthField
                id="identifier"
                label="Email or Phone"
                placeholder="Email or phone number"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                error={identifierError}
                {...identifierField}
              />
              <AuthField
                id="password"
                label="Password"
                placeholder="Enter your password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                error={passwordError}
                labelAction={
                  <Link href="/forgot-password" className={AUTH_TEXT_LINK}>
                    Forgot Password?
                  </Link>
                }
                trailing={<PasswordToggle shown={showPassword} onToggle={togglePassword} />}
                {...passwordField}
              />

              {submitError && (
                <p role="alert" className="mt-2.5 text-center text-[13px] font-medium text-destructive">
                  {submitError}
                </p>
              )}

              <AuthSubmitButton busy={isSubmitting} busyLabel="Signing in…">
                Login
              </AuthSubmitButton>
            </form>

            <p className="pt-4 text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link href="/sign-up" className={`inline-flex items-center gap-1 font-semibold ${AUTH_TEXT_LINK}`}>
                Sign Up
                <ArrowRight aria-hidden size={12} />
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthShell>
  );
}
