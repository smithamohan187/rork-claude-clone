"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { queueWelcomeToast } from "@/lib/welcomeToast";
import { applyPendingInvite, captureInviteFromUrl, signUpFieldsFor } from "@/lib/pendingInvite";
import { checkedString, computeStrength, EMAIL_PATTERN, passwordProblem, toSignUpMessage } from "@/lib/authRules";

// What is wrong with the full name, or null if it is fine.
function nameProblem(name: string): string | null {
  if (name.length === 0) return "Full name is required";
  if (name.length < 2) return "Full name must be at least 2 characters";
  return name.length > 100 ? "Full name must be 100 characters or fewer" : null;
}

// Same limits as the backend registerSchema (backend/src/modules/auth/auth.schema.js),
// with the mobile app's wording.
const schema = z
  .object({
    fullName: z.string().trim().pipe(checkedString(nameProblem)),
    email: z.string().trim().regex(EMAIL_PATTERN, "Enter a valid email address"),
    // Optional, but must be a full 10-digit number if filled in (the box only keeps digits).
    phone: z.string().regex(/^(\d{10})?$/, "Phone number must be exactly 10 digits"),
    password: checkedString(passwordProblem),
    confirmPassword: z.string(),
    location: z.string().trim().min(1, "Location is required"),
    interests: z.array(z.string()).max(10, "Pick up to 10 areas of interest"),
    referralCode: z.string().trim().max(30, "Referral code must be 30 characters or fewer"),
  })
  .refine((values) => values.confirmPassword === values.password, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
    // Check this even when other boxes are wrong, so every problem shows at once.
    when: () => true,
  });
type FormValues = z.infer<typeof schema>;

const EMPTY_FORM: FormValues = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  location: "",
  interests: [],
  referralCode: "",
};

// All the logic behind the sign-up screen: form rules, submitting and redirects.
export function useSignUp() {
  const router = useRouter();
  const { signUp, isAuthenticated, authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // True from pressing "Create Account" until we leave, so the "already signed in" redirect
  // below doesn't cut off the success message (the app's holdAuthRedirect does the same).
  const [holdRedirect, setHoldRedirect] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  // Where to go after signing up when the visitor came from an invite link (else the dashboard).
  const [destination, setDestination] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    resetField,
    setValue,
    getValues,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
    // Like the app: errors appear when you submit and disappear when you start typing.
    reValidateMode: "onSubmit",
  });

  const password = useWatch({ control, name: "password" });
  const interests = useWatch({ control, name: "interests" });

  // Already had a valid session? Leave this page.
  // Someone invited to register a BUSINESS is sent to the business sign-up (the code travels along).
  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    captureInviteFromUrl().then((invite) => {
      if (invite?.content_type === "business_invite") router.replace(`/business-sign-up?invite=${encodeURIComponent(invite.code)}`);
    });
  }, [authLoading, isAuthenticated, router]);

  // A signed-in visitor who followed an invite link joins straight away.
  useEffect(() => {
    if (authLoading || !isAuthenticated || holdRedirect) return;
    captureInviteFromUrl()
      .then(applyPendingInvite)
      .then((to) => router.replace(to ?? "/dashboard"));
  }, [authLoading, isAuthenticated, holdRedirect, router]);

  // Signed up: go straight to the dashboard, which shows the welcome message as a toast.
  useEffect(() => {
    if (!succeeded) return;
    if (!destination) queueWelcomeToast("Registration successful! Welcome to TouchPoints.");
    // Don't leave the typed details behind for the next person on this browser.
    reset(EMPTY_FORM);
    router.replace(destination ?? "/dashboard");
  }, [succeeded, destination, reset, router]);

  // Next.js keeps this page alive (hidden) after you navigate away, so wipe the passwords
  // and old messages when that happens.
  useLayoutEffect(
    () => () => {
      resetField("password");
      resetField("confirmPassword");
      clearErrors();
      setShowPassword(false);
      setShowConfirm(false);
      setSubmitError(null);
      setHoldRedirect(false);
      setSucceeded(false);
      setDestination(null);
    },
    [resetField, clearErrors],
  );

  // Hide old error messages as soon as the visitor edits a field.
  const clearFeedback = useCallback(() => {
    clearErrors();
    setSubmitError(null);
  }, [clearErrors]);

  // Tick or untick one interest chip.
  const toggleInterest = useCallback(
    (id: string) => {
      const current = getValues("interests");
      setValue(
        "interests",
        current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
      );
      // Like the app, picking a chip leaves the other fields' messages on screen.
      clearErrors("interests");
    },
    [getValues, setValue, clearErrors],
  );

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setHoldRedirect(true);
    try {
      // The invite link (if any) decides which code the backend gets.
      const invite = await captureInviteFromUrl();
      await signUp({
        email: values.email.toLowerCase(),
        password: values.password,
        full_name: values.fullName,
        phone: values.phone || undefined,
        location: values.location,
        interests: values.interests.length ? values.interests : undefined,
        ...signUpFieldsFor(invite, values.referralCode.toUpperCase()),
      });
      // Joins the inviting business (with any welcome points) and picks the page to open.
      setDestination(await applyPendingInvite());
      setSucceeded(true);
    } catch (err) {
      setHoldRedirect(false);
      setSubmitError(toSignUpMessage(err));
    }
  });

  return {
    fields: {
      fullName: register("fullName", { onChange: clearFeedback }),
      email: register("email", { onChange: clearFeedback }),
      // Keep digits only, like the app's phone keypad.
      phone: register("phone", {
        onChange: (event: { target: { value: string } }) => {
          const digits = event.target.value.replace(/\D/g, "");
          if (digits !== event.target.value) setValue("phone", digits);
          clearFeedback();
        },
      }),
      password: register("password", { onChange: clearFeedback }),
      confirmPassword: register("confirmPassword", { onChange: clearFeedback }),
      location: register("location", { onChange: clearFeedback }),
      referralCode: register("referralCode", { onChange: clearFeedback }),
    },
    errors: {
      fullName: errors.fullName?.message,
      email: errors.email?.message,
      phone: errors.phone?.message,
      password: errors.password?.message,
      confirmPassword: errors.confirmPassword?.message,
      location: errors.location?.message,
      interests: errors.interests?.message,
      referralCode: errors.referralCode?.message,
    },
    interests,
    toggleInterest,
    hasPassword: password.length > 0,
    strength: computeStrength(password),
    showPassword,
    showConfirm,
    togglePassword: () => setShowPassword((shown) => !shown),
    toggleConfirm: () => setShowConfirm((shown) => !shown),
    submitError,
    isSubmitting,
    succeeded,
    // The form is only shown once we know the visitor is signed out (or is signing up now).
    showForm: !authLoading && (!isAuthenticated || holdRedirect),
    onSubmit,
  };
}
