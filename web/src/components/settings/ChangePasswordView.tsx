"use client";

import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import { AuthField } from "@/components/auth/AuthField";
import { PasswordToggle } from "@/components/auth/AuthControls";
import { FieldLabel } from "@/components/auth/FormParts";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { useChangePassword } from "@/hooks/useChangePassword";
import { SETTINGS_CARD, SectionLabel, SettingsPage } from "./SettingsParts";

// "Change Password" (web version of app/change-password.tsx): current, new and confirm boxes with
// show/hide eyes, a strength bar, and the same checks and messages as the app.
export function ChangePasswordView() {
  const c = useChangePassword();
  const { register, formState } = c.form;
  const errors = formState.errors;

  return (
    <SettingsPage title="Change Password" backHref="/settings/privacy-security" backLabel="Back to Privacy & Security">
      <form method="post" onSubmit={c.onSubmit} noValidate className={SETTINGS_CARD}>
        <SectionLabel>Update Your Password</SectionLabel>
        <p className="mb-5 text-[13px] leading-[18px] text-muted-foreground">
          Choose a strong password with a mix of letters, numbers, and symbols.
        </p>

        <AuthField
          id="cp-current"
          label={<FieldLabel text="Current Password" />}
          placeholder="Enter your current password"
          type={c.showCurrent ? "text" : "password"}
          autoComplete="current-password"
          aria-required
          error={errors.currentPassword?.message}
          trailing={<PasswordToggle shown={c.showCurrent} onToggle={c.toggleCurrent} label="current password" />}
          {...register("currentPassword", { onChange: () => c.form.clearErrors("currentPassword") })}
        />
        <AuthField
          id="cp-new"
          label={<FieldLabel text="New Password" />}
          placeholder="Create a new password"
          type={c.showNew ? "text" : "password"}
          autoComplete="new-password"
          aria-required
          error={errors.newPassword?.message}
          trailing={<PasswordToggle shown={c.showNew} onToggle={c.toggleNew} label="new password" />}
          below={c.hasNewPassword && <PasswordStrength strength={c.strength} />}
          {...register("newPassword", { onChange: () => c.form.clearErrors("newPassword") })}
        />
        <AuthField
          id="cp-confirm"
          label={<FieldLabel text="Confirm New Password" />}
          placeholder="Re-enter your new password"
          type={c.showConfirm ? "text" : "password"}
          autoComplete="new-password"
          aria-required
          error={errors.confirmPassword?.message}
          trailing={<PasswordToggle shown={c.showConfirm} onToggle={c.toggleConfirm} label="confirm password" />}
          {...register("confirmPassword", { onChange: () => c.form.clearErrors("confirmPassword") })}
        />

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/settings/privacy-security"
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-[15px] font-semibold text-muted-foreground outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={!c.canSubmit || c.isSaving}
            className="flex h-12 min-w-48 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-50"
          >
            {c.isSaving ? (
              <>
                <LoaderCircle aria-hidden className="size-5 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Password"
            )}
          </button>
        </div>
      </form>
    </SettingsPage>
  );
}
