"use client";

import { useSignUp } from "@/hooks/useSignUp";
import { AuthChecking, PasswordToggle } from "./AuthControls";
import { AuthField } from "./AuthField";
import { AuthShell } from "./AuthShell";
import { FieldLabel, FormError, FormSection, SignUpFooter, SuccessNotice } from "./FormParts";
import { InterestPicker } from "./InterestPicker";
import { PasswordStrength } from "./PasswordStrength";

// The sign-up card — web version of app/(auth)/sign-up.tsx.
export function SignUpForm() {
  const {
    fields,
    errors,
    interests,
    toggleInterest,
    hasPassword,
    strength,
    showPassword,
    showConfirm,
    togglePassword,
    toggleConfirm,
    submitError,
    isSubmitting,
    succeeded,
    showForm,
    onSubmit,
  } = useSignUp();

  return (
    <AuthShell
      layout="wide"
      notice={<SuccessNotice message={succeeded ? "Registration successful! Welcome to TouchPoints." : null} />}
    >
      <h1 className="text-[26px] leading-8 font-bold tracking-[-0.4px]">Create your account</h1>
      <div aria-hidden className="mt-2.5 mb-5 h-1 w-9 rounded-full bg-primary" />

      {!showForm ? (
        <AuthChecking />
      ) : (
        // method="post" keeps the password out of the address bar if the page's script is not ready.
        <form method="post" onSubmit={onSubmit} noValidate>
          <FormSection title="Personal info">
            <AuthField
              id="signup-name"
              label={<FieldLabel text="Full Name" />}
              placeholder="John Doe"
              aria-required
              autoComplete="name"
              autoCapitalize="words"
              maxLength={100}
              error={errors.fullName}
              {...fields.fullName}
            />
            <AuthField
              id="signup-email"
              label={<FieldLabel text="Email Address" />}
              placeholder="you@example.com"
              type="email"
              aria-required
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              error={errors.email}
              {...fields.email}
            />
            <AuthField
              id="signup-phone"
              label={<FieldLabel text="Phone Number" optional />}
              placeholder="98765 43210"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              error={errors.phone}
              leading={
                <span className="ml-4 border-r border-field-rule pr-2.5 text-[15px] font-semibold">+91</span>
              }
              {...fields.phone}
            />
            <AuthField
              id="signup-location"
              label={<FieldLabel text="Location" />}
              placeholder="City or area you're in"
              aria-required
              autoComplete="address-level2"
              autoCapitalize="words"
              error={errors.location}
              {...fields.location}
            />
          </FormSection>

          <FormSection title="Security">
            <AuthField
              id="signup-password"
              label={<FieldLabel text="Password" />}
              placeholder="Create a password"
              type={showPassword ? "text" : "password"}
              aria-required
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              error={errors.password}
              trailing={<PasswordToggle shown={showPassword} onToggle={togglePassword} />}
              below={hasPassword && <PasswordStrength strength={strength} />}
              {...fields.password}
            />
            <AuthField
              id="signup-confirm"
              label={<FieldLabel text="Confirm Password" />}
              placeholder="Re-enter your password"
              type={showConfirm ? "text" : "password"}
              aria-required
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              error={errors.confirmPassword}
              trailing={
                <PasswordToggle shown={showConfirm} onToggle={toggleConfirm} label="confirm password" />
              }
              {...fields.confirmPassword}
            />
          </FormSection>

          <FormSection title="Preferences">
            <div className="min-w-0 md:col-span-2">
              <InterestPicker selected={interests} onToggle={toggleInterest} error={errors.interests} />
            </div>
            <AuthField
              id="signup-referral"
              label={<FieldLabel text="Referral Code" optional />}
              placeholder="Enter code if you have one"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              error={errors.referralCode}
              hint="Connect with the friend who invited you to TouchPoints."
              {...fields.referralCode}
            />
          </FormSection>

          <FormError message={submitError} />

          <SignUpFooter busy={isSubmitting} busyLabel="Creating account…" disabled={succeeded}>
            Create Account
          </SignUpFooter>
        </form>
      )}
    </AuthShell>
  );
}
