"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { toPlainMessage } from "@/lib/errors";
import { applyPendingInvite, captureInviteFromUrl } from "@/lib/pendingInvite";
import { readReturnTo } from "@/lib/returnTo";

// Says what is wrong with the "email or phone" box, or null if it is fine.
// Same limits as the backend loginSchema: an email, or a phone number of 10–15 digits.
function identifierProblem(value: string): string | null {
  const text = value.trim();
  if (!text) return "Email or phone number is required";
  if (text.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? null : "Enter a valid email address";
  }
  const digits = text.replace(/\D/g, "").length;
  if (digits === 0) return "Enter a valid email or phone number";
  return digits >= 10 && digits <= 15 ? null : "Enter a valid phone number (10–15 digits)";
}

// Tidy the value the same way the mobile app does before sending it.
function normaliseIdentifier(value: string): string {
  return value.includes("@") ? value.trim().toLowerCase() : value.replace(/\D/g, "");
}

const schema = z.object({
  identifier: z.string().superRefine((value, ctx) => {
    const message = identifierProblem(value);
    if (message) ctx.addIssue({ code: "custom", message });
  }),
  password: z
    .string()
    .min(1, { message: "Password is required", abort: true })
    .min(8, "Password must be at least 8 characters"),
});
type FormValues = z.infer<typeof schema>;

// All the logic behind the sign-in screen: form rules, submitting and redirects.
export function useSignIn() {
  const router = useRouter();
  const { signIn, isAuthenticated, authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // True from pressing Login until we leave, so the redirect below waits for an invite link to be used.
  const [holdRedirect, setHoldRedirect] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    resetField,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: "", password: "" },
    // Like the app: errors appear when you press Login and disappear when you start typing.
    reValidateMode: "onSubmit",
  });

  // Signed in (just now, or already had a valid session)? Leave this page, going back to the
  // page the visitor first asked for (?next=) if there was one.
  // A visitor who followed an invite link joins that business first.
  useEffect(() => {
    if (authLoading || !isAuthenticated || holdRedirect) return;
    captureInviteFromUrl()
      .then(applyPendingInvite)
      .then((to) => router.replace(to ?? readReturnTo() ?? "/dashboard"));
  }, [authLoading, isAuthenticated, holdRedirect, router]);

  // Next.js keeps this page alive (hidden) after you navigate away, so wipe the password
  // and any old error messages when that happens.
  useLayoutEffect(
    () => () => {
      resetField("password");
      clearErrors();
      setShowPassword(false);
      setSubmitError(null);
      setHoldRedirect(false);
    },
    [resetField, clearErrors],
  );

  // Hide old error messages as soon as the visitor edits a field.
  const clearFeedback = useCallback(() => {
    clearErrors();
    setSubmitError(null);
  }, [clearErrors]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setHoldRedirect(true);
    try {
      await signIn({
        identifier: normaliseIdentifier(values.identifier),
        password: values.password,
      });
      // Don't leave the typed details behind for the next person on this browser.
      reset();
      // Use the invite link (if any): subscribes them to the business and opens its page.
      await captureInviteFromUrl();
      router.replace((await applyPendingInvite()) ?? readReturnTo() ?? "/dashboard");
    } catch (err) {
      setHoldRedirect(false);
      setSubmitError(toPlainMessage(err, "Login failed. Please try again."));
    }
  });

  return {
    identifierField: register("identifier", { onChange: clearFeedback }),
    passwordField: register("password", { onChange: clearFeedback }),
    identifierError: errors.identifier?.message,
    passwordError: errors.password?.message,
    submitError,
    isSubmitting,
    showPassword,
    togglePassword: () => setShowPassword((shown) => !shown),
    // The form is only shown once we know the visitor is signed out.
    showForm: !authLoading && !isAuthenticated,
    onSubmit,
  };
}
