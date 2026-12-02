"use client";

import { useBusinessSignUp } from "@/hooks/useBusinessSignUp";
import { AUTH_TEXT_LINK, AuthChecking, PasswordToggle } from "./AuthControls";
import { AuthField } from "./AuthField";
import { AuthSelect } from "./AuthSelect";
import { AuthShell } from "./AuthShell";
import { FieldLabel, FormError, FormSection, SignUpFooter, SuccessNotice } from "./FormParts";
import { PasswordStrength } from "./PasswordStrength";

// The business sign-up card — web version of app/(auth)/business-sign-up.tsx.
export function BusinessSignUpForm() {
  const {
    fields,
    errors,
    categories,
    categoryChosen,
    hasPassword,
    strength,
    showPassword,
    showConfirm,
    togglePassword,
    toggleConfirm,
    accountCreated,
    submitError,
    isSubmitting,
    succeeded,
    showForm,
    onSubmit,
  } = useBusinessSignUp();

  return (
    <AuthShell
      layout="wide"
      notice={
        <SuccessNotice
          message={succeeded ? "Business account created! Let's finish setting things up." : null}
        />
      }
    >
      <h1 className="text-[26px] leading-8 font-bold tracking-[-0.4px]">Set up your business</h1>
      <p className="mt-1.5 text-[13px] text-muted-foreground">
        Just the basics for now — you can finish the rest from your dashboard.
      </p>
      <div aria-hidden className="mt-3 mb-5 h-1 w-9 rounded-full bg-primary" />

      {!showForm ? (
        <AuthChecking />
      ) : (
        // method="post" keeps the password out of the address bar if the page's script is not ready.
        <form method="post" onSubmit={onSubmit} noValidate>
          <FormSection title="Business info">
            <AuthField
              id="business-name"
              label={<FieldLabel text="Business Name" />}
              placeholder="e.g. Brew & Co"
              aria-required
              autoComplete="organization"
              autoCapitalize="words"
              maxLength={100}
              error={errors.businessName}
              {...fields.businessName}
            />
            <div className="min-w-0">
              <AuthSelect
                id="business-category"
                label={<FieldLabel text="Category" />}
                placeholder={categories.isLoading ? "Loading categories…" : "Select a category"}
                chosen={categoryChosen}
                options={categories.options}
                aria-required
                aria-busy={categories.isLoading}
                error={errors.categoryId}
                {...fields.categoryId}
              />
              {categories.hasFailed && (
                <p role="alert" className="-mt-2 mb-3.5 pl-1 text-xs font-medium text-destructive">
                  We couldn&apos;t load the categories.{" "}
                  <button
                    type="button"
                    onClick={categories.retry}
                    className={`cursor-pointer py-1 font-semibold underline ${AUTH_TEXT_LINK}`}
                  >
                    Try again
                  </button>
                </p>
              )}
            </div>
          </FormSection>

          <FormSection title="Account">
            <div className="min-w-0 md:col-span-2">
              <AuthField
                id="business-email"
                label={<FieldLabel text="Email Address" />}
                placeholder="you@example.com"
                type="email"
                aria-required
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                readOnly={accountCreated}
                hint={accountCreated ? "Your account is already created with this email." : undefined}
                error={errors.email}
                {...fields.email}
              />
            </div>
            <AuthField
              id="business-password"
              label={<FieldLabel text="Password" />}
              placeholder="Create a password"
              type={showPassword ? "text" : "password"}
              aria-required
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              readOnly={accountCreated}
              error={errors.password}
              trailing={<PasswordToggle shown={showPassword} onToggle={togglePassword} />}
              below={hasPassword && <PasswordStrength strength={strength} />}
              {...fields.password}
            />
            <AuthField
              id="business-confirm"
              label={<FieldLabel text="Confirm Password" />}
              placeholder="Re-enter your password"
              type={showConfirm ? "text" : "password"}
              aria-required
              autoComplete="new-password"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              readOnly={accountCreated}
              error={errors.confirmPassword}
              trailing={
                <PasswordToggle shown={showConfirm} onToggle={toggleConfirm} label="confirm password" />
              }
              {...fields.confirmPassword}
            />
          </FormSection>

          <FormError message={submitError} />

          <SignUpFooter busy={isSubmitting} busyLabel="Setting up…" disabled={succeeded}>
            Create Business Account
          </SignUpFooter>
        </form>
      )}
    </AuthShell>
  );
}
