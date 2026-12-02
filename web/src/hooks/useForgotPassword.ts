"use client";

import { useCallback, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { requestPasswordReset } from "@/lib/api/services/auth.service";
import { checkedString, EMAIL_PATTERN, toApiFieldMessage } from "@/lib/authRules";
import { toPlainMessage } from "@/lib/errors";

// Same two checks as the app: something typed, and it looks like an email.
const schema = z.object({
  email: checkedString((value) => {
    const text = value.trim();
    if (!text) return "Please enter your email address.";
    return EMAIL_PATTERN.test(text) ? null : "Enter a valid email address.";
  }),
});
type FormValues = z.infer<typeof schema>;

// Logic for the Forgot Password page: check the email, ask for a code, move to the next step.
export function useForgotPassword() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const request = useMutation({ mutationFn: requestPasswordReset });

  const {
    register,
    handleSubmit,
    clearErrors,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    reValidateMode: "onSubmit",
  });

  // Next.js keeps this page alive (hidden) after you navigate away, so wipe the box and messages.
  useLayoutEffect(
    () => () => {
      setValue("email", "");
      clearErrors();
      setSubmitError(null);
    },
    [setValue, clearErrors],
  );

  // Hide old messages as soon as the visitor edits the box.
  const clearFeedback = useCallback(() => {
    clearErrors();
    setSubmitError(null);
  }, [clearErrors]);

  // Request the code, then open the page where it is entered (email travels in the address).
  const onSubmit = handleSubmit(async ({ email }) => {
    setSubmitError(null);
    const clean = email.trim().toLowerCase();
    try {
      await request.mutateAsync(clean);
      router.replace(`/password-reset-sent?email=${encodeURIComponent(clean)}`);
    } catch (err) {
      setSubmitError(toApiFieldMessage(toPlainMessage(err, "We could not send the code. Please try again.")));
    }
  });

  return {
    emailField: register("email", { onChange: clearFeedback, setValueAs: (v: string) => v.toLowerCase() }),
    emailError: errors.email?.message,
    submitError,
    isSubmitting: request.isPending,
    onSubmit,
  };
}
