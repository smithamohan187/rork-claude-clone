"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { queueWelcomeToast } from "@/lib/welcomeToast";
import { useBusinessCategories } from "@/hooks/useCategories";
import { completeOnboarding, registerBusiness } from "@/lib/api/services/business.service";
import { businessInviteCode, captureInviteFromUrl, clearPendingInvite } from "@/lib/pendingInvite";
import { checkedString, computeStrength, EMAIL_PATTERN, passwordProblem, toSignUpMessage } from "@/lib/authRules";

// What is wrong with the business name, or null if it is fine. The name is also sent as the
// account's full_name, so the backend's 2–100 character limit applies.
function businessNameProblem(name: string): string | null {
  if (name.length === 0) return "Business name is required";
  if (name.length < 2) return "Business name must be at least 2 characters";
  return name.length > 100 ? "Business name must be 100 characters or fewer" : null;
}

// Same limits as the backend registerSchema and registerBusinessSchema, with the app's wording.
const schema = z
  .object({
    businessName: z.string().trim().pipe(checkedString(businessNameProblem)),
    // The box has no value at all while the list is still loading.
    categoryId: z.string("Please select a category").min(1, "Please select a category"),
    email: z.string().trim().regex(EMAIL_PATTERN, "Enter a valid email address"),
    password: checkedString(passwordProblem),
    confirmPassword: z.string(),
  })
  .refine((values) => values.confirmPassword === values.password, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
    // Check this even when other boxes are wrong, so every problem shows at once.
    when: () => true,
  });
type FormValues = z.infer<typeof schema>;

const EMPTY_FORM: FormValues = {
  businessName: "",
  categoryId: "",
  email: "",
  password: "",
  confirmPassword: "",
};

// All the logic behind the business sign-up screen (web version of hooks/useBusinessSignUp.ts).
// Like the app it does two steps: create an ordinary account, then add a business to it.
export function useBusinessSignUp() {
  const router = useRouter();
  const { signUp, refreshSession, isAuthenticated, authLoading } = useAuth();
  const categories = useBusinessCategories();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // True from pressing the button until we leave, so the "already signed in" redirect below
  // doesn't cut off step two or the success message.
  const [holdRedirect, setHoldRedirect] = useState(false);
  // True once step one has worked. A retry must then skip it, or the server would answer
  // "Email already registered".
  const [accountCreated, setAccountCreated] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    resetField,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
    // Like the app: errors appear when you submit and disappear when you start typing.
    reValidateMode: "onSubmit",
  });

  const password = useWatch({ control, name: "password" });
  const categoryId = useWatch({ control, name: "categoryId" });

  // Already had a valid session? Leave this page.
  useEffect(() => {
    if (!authLoading && isAuthenticated && !holdRedirect) router.replace("/dashboard");
  }, [authLoading, isAuthenticated, holdRedirect, router]);

  // Signed up: go straight to the dashboard, which shows the welcome message as a toast.
  useEffect(() => {
    if (!succeeded) return;
    queueWelcomeToast("Business account created! Let's finish setting things up.");
    // Don't leave the typed details behind for the next person on this browser.
    reset(EMPTY_FORM);
    router.replace("/dashboard");
  }, [succeeded, reset, router]);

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
      setAccountCreated(false);
      setSucceeded(false);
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

    // Step one: the account (the business name doubles as its name, as in the app).
    if (!accountCreated) {
      try {
        await signUp({
          email: values.email.toLowerCase(),
          password: values.password,
          full_name: values.businessName,
        });
      } catch (err) {
        setHoldRedirect(false);
        setSubmitError(toSignUpMessage(err));
        return;
      }
      setAccountCreated(true);
    }

    // Step two: the business itself, then mark its setup as done. Both are safe to repeat.
    try {
      // An "invite a business" link (if any): the backend makes the inviter a member of this business.
      const inviteCode = businessInviteCode(await captureInviteFromUrl());
      const business = await registerBusiness({
        business_name: values.businessName,
        category_id: values.categoryId,
        business_type: "goodwill",
        inhouse_referral: false,
        invite_code: inviteCode,
      });
      if (inviteCode) clearPendingInvite();
      await completeOnboarding(business.id);
    } catch (err) {
      setSubmitError(
        `Your account was created, but your business setup didn't finish. ${toSignUpMessage(err).replace(/\.$/, "")}. Press “Create Business Account” to try again.`,
      );
      return;
    }

    // The server has switched to the business profile; pick that up. The business exists
    // either way, so a failure here is ignored (a page reload loads the session again).
    await refreshSession().catch(() => {});
    setSucceeded(true);
  });

  return {
    fields: {
      businessName: register("businessName", { onChange: clearFeedback }),
      categoryId: register("categoryId", { onChange: clearFeedback }),
      email: register("email", { onChange: clearFeedback }),
      password: register("password", { onChange: clearFeedback }),
      confirmPassword: register("confirmPassword", { onChange: clearFeedback }),
    },
    errors: {
      businessName: errors.businessName?.message,
      categoryId: errors.categoryId?.message,
      email: errors.email?.message,
      password: errors.password?.message,
      confirmPassword: errors.confirmPassword?.message,
    },
    categories: {
      options: categories.data ?? [],
      isLoading: categories.isFetching && !categories.data,
      hasFailed: categories.isError && !categories.data && !categories.isFetching,
      retry: () => void categories.refetch(),
    },
    categoryChosen: Boolean(categoryId),
    hasPassword: password.length > 0,
    strength: computeStrength(password),
    showPassword,
    showConfirm,
    togglePassword: () => setShowPassword((shown) => !shown),
    toggleConfirm: () => setShowConfirm((shown) => !shown),
    accountCreated,
    submitError,
    isSubmitting,
    succeeded,
    // The form is only shown once we know the visitor is signed out (or is signing up now).
    showForm: !authLoading && (!isAuthenticated || holdRedirect),
    onSubmit,
  };
}
