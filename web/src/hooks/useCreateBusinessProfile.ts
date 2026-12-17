"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { useBusinessCategories } from "@/hooks/useCategories";
import { completeOnboarding, fetchMyBusinessDetails, registerBusiness } from "@/lib/api/services/business.service";
import { businessInviteCode, captureInviteFromUrl, clearPendingInvite } from "@/lib/pendingInvite";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";

// Same rules as the app's short form (name and category) and the backend.
const schema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(100, "Business name must be 100 characters or fewer"),
  categoryId: z.string().min(1, "Category is required"),
});
type Values = z.infer<typeof schema>;

// "Create Business Profile" (web version of app/create-business-profile.tsx and the name + category
// part of hooks/useCreateBusiness.ts). It is the only way a customer adds a business, and it also
// edits the name and category of an existing one. Everything else is filled in later from the dashboard.
export function useCreateBusinessProfile() {
  const router = useRouter();
  const { user, authLoading, refreshSession } = useAuth();
  const categories = useBusinessCategories();
  const [submitError, setSubmitError] = useState<string | null>(null);

  // The business this account already has, if any.
  const existing = useQuery({
    queryKey: ["my-business-details", user?.user_id ?? "nobody"],
    queryFn: fetchMyBusinessDetails,
    enabled: Boolean(user),
    staleTime: 0,
    retry: false,
  });
  const saved = existing.data ?? null;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    // Re-read when the saved business arrives (the form is remounted with its values).
    values: { businessName: saved?.name ?? "", categoryId: saved?.category_id ?? "" },
    reValidateMode: "onSubmit",
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      // The server overwrites every field it is given and clears the ones left out, so an existing
      // business's other details are sent back unchanged (same as the app).
      const inviteCode = saved ? undefined : businessInviteCode(await captureInviteFromUrl());
      const business = await registerBusiness({
        business_name: values.businessName,
        category_id: values.categoryId,
        business_type: saved?.business_type ?? "goodwill",
        inhouse_referral: saved?.inhouse_referral ?? false,
        inhouse_referral_url: saved?.inhouse_referral ? (saved.inhouse_referral_url ?? undefined) : undefined,
        description: saved?.description || undefined,
        phone: saved?.phone || undefined,
        website: saved?.website || undefined,
        address: saved?.address || undefined,
        city: saved?.city || undefined,
        state: saved?.state || undefined,
        country: saved?.country || undefined,
        invite_code: inviteCode,
      });
      if (inviteCode) clearPendingInvite();
      await completeOnboarding(business.id);
      // The server has switched this account to its business profile; pick that up.
      await refreshSession().catch(() => {});
      queueWelcomeToast(saved ? "Business updated." : "Business created successfully!");
      router.replace("/dashboard");
    } catch (err) {
      setSubmitError(toPlainMessage(err, "Something went wrong. Please try again."));
    }
  });

  return {
    form,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
    submitError,
    clearError: () => setSubmitError(null),
    isEditing: Boolean(saved),
    // The page waits for this before showing the form, so a saved business is never overwritten by an empty form.
    // (the category list too: a dropdown cannot show a saved choice before its options exist)
    isLoading: authLoading || !user || existing.isPending || (categories.isPending && !categories.isError),
    loadError: existing.isError ? toPlainMessage(existing.error, "Could not load your business.") : null,
    retry: () => existing.refetch(),
    categories: {
      options: categories.data ?? [],
      isLoading: categories.isFetching && !categories.data,
      hasFailed: categories.isError && !categories.data && !categories.isFetching,
      retry: () => void categories.refetch(),
    },
  };
}
