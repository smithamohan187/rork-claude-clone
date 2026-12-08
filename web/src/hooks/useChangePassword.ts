"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { changePassword } from "@/lib/api/services/account.service";
import { computeStrength, toApiFieldMessage } from "@/lib/authRules";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";

// Same rules and wording as app/change-password.tsx (and the backend's changePasswordSchema).
const NEW_PASSWORD_MESSAGE = "Password must be at least 8 characters with an uppercase letter, a number, and a symbol";

const schema = z
  .object({
    currentPassword: z.string(),
    newPassword: z.string(),
    confirmPassword: z.string(),
  })
  .superRefine((v, ctx) => {
    if (!v.currentPassword.trim()) {
      ctx.addIssue({ code: "custom", path: ["currentPassword"], message: "Current password is required" });
    }
    if (v.newPassword.length < 8 || !/(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/.test(v.newPassword)) {
      ctx.addIssue({ code: "custom", path: ["newPassword"], message: NEW_PASSWORD_MESSAGE });
    }
    if (v.newPassword !== v.confirmPassword) {
      ctx.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match" });
    }
    if (v.currentPassword === v.newPassword && v.currentPassword.length > 0) {
      ctx.addIssue({ code: "custom", path: ["newPassword"], message: "New password must be different from current" });
    }
  });
export type ChangePasswordValues = z.infer<typeof schema>;

// All the logic of the Change Password page: the form, the show/hide eyes, and saving.
export function useChangePassword() {
  const router = useRouter();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const { currentPassword, newPassword, confirmPassword } = useWatch({ control: form.control });

  const mutation = useMutation({
    mutationFn: (values: ChangePasswordValues) => changePassword(values.currentPassword, values.newPassword),
    onSuccess: () => {
      // Back to Privacy & Security, which shows this message once (like the app's "Password Updated" alert).
      queueWelcomeToast("Password updated. Your password has been changed successfully.");
      router.push("/settings/privacy-security");
    },
    onError: (err) => {
      // The app puts every server answer under the Current Password box (usually "Current password is incorrect").
      const message = toApiFieldMessage(toPlainMessage(err, "Failed to update password"));
      form.setError("currentPassword", { type: "server", message });
    },
  });

  // Runs the checks, then sends the new password.
  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return {
    form,
    onSubmit,
    isSaving: mutation.isPending,
    // Like the app, the button stays off until all three boxes have something in them.
    canSubmit: Boolean(currentPassword && newPassword && confirmPassword),
    strength: computeStrength(newPassword ?? ""),
    hasNewPassword: Boolean(newPassword),
    showCurrent,
    showNew,
    showConfirm,
    toggleCurrent: () => setShowCurrent((s) => !s),
    toggleNew: () => setShowNew((s) => !s),
    toggleConfirm: () => setShowConfirm((s) => !s),
  };
}
