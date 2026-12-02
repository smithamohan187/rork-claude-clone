"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { requestPasswordReset, resetPassword } from "@/lib/api/services/auth.service";
import { checkedString, passwordProblem, toApiFieldMessage } from "@/lib/authRules";
import { toPlainMessage } from "@/lib/errors";

// The backend only allows a new code this long after the last one.
const RESEND_WAIT_SECONDS = 60;
// After a successful reset, the visitor is sent to the login page after this long.
const REDIRECT_DELAY_MS = 4000;

const schema = z
  .object({
    code: checkedString((value) => (/^\d{6}$/.test(value) ? null : "Enter the 6-digit code")),
    password: checkedString(passwordProblem),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
type FormValues = z.infer<typeof schema>;

// Logic for the "enter your code and a new password" page.
export function useResetPassword(email: string) {
  const router = useRouter();
  const { isAuthenticated, signOut } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  // The moment when "Resend" unlocks. Using a clock time (not a counter) keeps the countdown
  // right even when the browser slows down timers in a background tab.
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_WAIT_SECONDS * 1000);
  const [now, setNow] = useState(() => Date.now());

  const reset = useMutation({ mutationFn: resetPassword });
  const resend = useMutation({ mutationFn: requestPasswordReset });

  const {
    register,
    handleSubmit,
    reset: resetForm,
    clearErrors,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: "", password: "", confirmPassword: "" },
    reValidateMode: "onSubmit",
  });

  // Tick once a second until the resend wait is over.
  useEffect(() => {
    if (done || now >= resendAt) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [now, resendAt, done]);

  // After success, go to the login page by ourselves.
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => router.replace("/sign-in"), REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [done, router]);

  // Next.js keeps this page alive (hidden) after you navigate away: wipe the code, passwords
  // and messages so nothing sensitive is left behind.
  useLayoutEffect(
    () => () => {
      resetForm({ code: "", password: "", confirmPassword: "" });
      setShowPassword(false);
      setSubmitError(null);
      setNotice(null);
    },
    [resetForm],
  );

  // Hide old messages as soon as the visitor edits a box.
  const clearFeedback = useCallback(() => {
    clearErrors();
    setSubmitError(null);
  }, [clearErrors]);

  // Send the code and new password to the backend.
  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setNotice(null);
    try {
      await reset.mutateAsync({ email, code: values.code, newPassword: values.password });
      // Don't keep the typed password around.
      resetForm({ code: "", password: "", confirmPassword: "" });
      setShowPassword(false);
      // The reset signs the user out everywhere, so drop any session held by this tab too.
      if (isAuthenticated) await signOut().catch(() => undefined);
      setDone(true);
    } catch (err) {
      setSubmitError(toApiFieldMessage(toPlainMessage(err, "We could not reset your password. Please try again.")));
    }
  });

  // Ask for a fresh code.
  const onResend = useCallback(async () => {
    setSubmitError(null);
    setNotice(null);
    try {
      await resend.mutateAsync(email);
      setValue("code", "");
      clearErrors();
      setResendAt(Date.now() + RESEND_WAIT_SECONDS * 1000);
      setNow(Date.now());
      setNotice("If an account exists for this email, a new code is on its way.");
    } catch (err) {
      setSubmitError(toApiFieldMessage(toPlainMessage(err, "We could not send the code. Please try again.")));
    }
  }, [email, resend, setValue, clearErrors]);

  return {
    codeField: register("code", {
      onChange: (e) => {
        // Keep only digits in the code box.
        e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
        clearFeedback();
      },
    }),
    passwordField: register("password", { onChange: clearFeedback }),
    confirmField: register("confirmPassword", { onChange: clearFeedback }),
    codeError: errors.code?.message,
    passwordError: errors.password?.message,
    confirmError: errors.confirmPassword?.message,
    submitError,
    notice,
    done,
    isSaving: reset.isPending,
    isResending: resend.isPending,
    secondsLeft: Math.max(0, Math.ceil((resendAt - now) / 1000)),
    showPassword,
    togglePassword: () => setShowPassword((shown) => !shown),
    onSubmit,
    onResend,
  };
}
