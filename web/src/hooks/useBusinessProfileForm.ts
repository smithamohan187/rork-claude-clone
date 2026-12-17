"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { useBusinessCategories } from "@/hooks/useCategories";
import {
  completeOnboarding,
  fetchMyBusinessDetails,
  registerBusiness,
  removeBusinessPhoto,
  uploadBusinessPhoto,
  type BusinessHour,
} from "@/lib/api/services/business.service";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";

// "complete": the dashboard checklist's "Complete your profile" (photo and the full location are required).
// "edit": Settings -> Edit Business Profile (also name, category and opening hours; nothing but the name and category is required).
export type ProfileFormMode = "complete" | "edit";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // the server's limit
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// Monday first when shown (day_of_week 0 is Sunday).
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

// Same limits as the backend (business.validation.js) with the app's wording.
const phoneOk = (v: string) => v === "" || /^\+?[\d\s\-()+]{7,20}$/.test(v);
const urlOk = (v: string) => v === "" || /^https?:\/\/\S+$/i.test(v);

function schemaFor(mode: ProfileFormMode) {
  const required = (label: string) => (mode === "complete" ? z.string().trim().min(1, `${label} is required`) : z.string().trim());
  return z.object({
    businessName: mode === "edit" ? z.string().trim().min(1, "Business name is required").max(100, "Business name must be 100 characters or fewer") : z.string(),
    categoryId: mode === "edit" ? z.string().min(1, "Category is required") : z.string(),
    description: z.string().trim().max(500, "Description must be 500 characters or fewer"),
    phone: z.string().trim().refine(phoneOk, "Enter a valid phone number"),
    website: z.string().trim().refine(urlOk, "Website must start with http:// or https://"),
    inhouseReferralUrl: z.string().trim(),
    address: required("Address"),
    city: required("City"),
    state: required("State"),
    country: required("Country"),
  });
}
export type ProfileFormValues = z.infer<ReturnType<typeof schemaFor>>;

// "09:00:00" or "09:00" -> "09:00" (what the time boxes use).
const hhmm = (v: string | null | undefined) => (v ? v.slice(0, 5) : "");

const DEFAULT_HOURS: BusinessHour[] = [0, 1, 2, 3, 4, 5, 6].map((day_of_week) => ({ day_of_week, open_time: "09:00", close_time: "18:00", is_closed: false }));

// Everything behind "Finish your business profile" and "Edit Business" (web version of hooks/useCompleteBusinessProfile.ts
// and hooks/useEditBusiness.ts). Saving updates the business, uploads a new photo if one was chosen, and marks setup done.
export function useBusinessProfileForm(mode: ProfileFormMode) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const categories = useBusinessCategories();

  const existing = useQuery({
    queryKey: ["my-business-details", user?.user_id ?? "nobody"],
    queryFn: fetchMyBusinessDetails,
    enabled: Boolean(user) && isBusiness,
    staleTime: 0,
    retry: false,
  });
  const saved = existing.data ?? null;

  const schema = useMemo(() => schemaFor(mode), [mode]);
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    values: {
      businessName: saved?.name ?? "",
      categoryId: saved?.category_id ?? "",
      description: saved?.description ?? "",
      phone: saved?.phone ?? "",
      website: saved?.website ?? "",
      inhouseReferralUrl: saved?.inhouse_referral_url ?? "",
      address: saved?.address ?? "",
      city: saved?.city ?? "",
      state: saved?.state ?? "",
      country: saved?.country ?? "",
    },
    reValidateMode: "onSubmit",
  });

  // The choices that are not plain text boxes.
  const [businessType, setBusinessType] = useState<"goodwill" | "incentivised" | null>(null);
  const [inhouse, setInhouse] = useState<boolean | null>(null);
  const [hours, setHours] = useState<BusinessHour[] | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [referralUrlError, setReferralUrlError] = useState<string | null>(null);
  const [hourErrors, setHourErrors] = useState<Record<number, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // What the form shows: the person's own change, else what is saved.
  const typeShown = businessType ?? saved?.business_type ?? "goodwill";
  const inhouseShown = inhouse ?? saved?.inhouse_referral ?? false;
  const hoursShown: BusinessHour[] =
    hours ??
    (saved?.hours?.length
      ? DEFAULT_HOURS.map((d) => {
          const s = saved.hours.find((h) => h.day_of_week === d.day_of_week);
          return s ? { day_of_week: d.day_of_week, open_time: hhmm(s.open_time) || "09:00", close_time: hhmm(s.close_time) || "18:00", is_closed: s.is_closed } : { ...d, is_closed: true };
        })
      : DEFAULT_HOURS);

  // A preview picture for a newly chosen file (released when it changes or the page closes).
  useEffect(() => {
    if (!photoFile) return;
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const currentPhoto = photoFile ? photoPreview : photoRemoved ? null : (saved?.logo_url ?? saved?.cover_url ?? null);

  function choosePhoto(file: File | null) {
    setPhotoError(null);
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError("Unsupported file. Please choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError("Image is too large. Please choose a file under 10MB.");
      return;
    }
    setPhotoFile(file);
    setPhotoRemoved(false);
  }
  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoRemoved(true);
    setPhotoError(null);
  }
  function updateHour(day: number, patch: Partial<BusinessHour>) {
    setHours(hoursShown.map((h) => (h.day_of_week === day ? { ...h, ...patch } : h)));
    setHourErrors((e) => {
      const { [day]: _drop, ...rest } = e;
      void _drop;
      return rest;
    });
  }

  // The checks the form library does not do: the photo, the referral URL and the opening hours.
  // Returns true when something is wrong (and shows it). Run on every Save, so all problems appear together.
  function extraChecksFail(referralUrl: string): boolean {
    let blocked = false;
    setReferralUrlError(null);
    if (mode === "complete" && !currentPhoto) {
      setPhotoError("Business photo is required");
      blocked = true;
    }
    if (inhouseShown && !/^https?:\/\/\S+$/i.test(referralUrl)) {
      setReferralUrlError("Enter your in-house referral website URL (starting http:// or https://), or turn the toggle off.");
      blocked = true;
    }
    const errs: Record<number, string> = {};
    if (mode === "edit") {
      for (const h of hoursShown) {
        if (h.is_closed) continue;
        if (!h.open_time) errs[h.day_of_week] = "Open time required";
        else if (!h.close_time) errs[h.day_of_week] = "Close time required";
        else if (h.close_time <= h.open_time) errs[h.day_of_week] = "Close time must be after open time";
      }
    }
    setHourErrors(errs);
    return blocked || Object.keys(errs).length > 0;
  }

  const onSubmit = form.handleSubmit(
    async (values) => {
    if (!saved) return;
    setSubmitError(null);
    if (extraChecksFail(values.inhouseReferralUrl)) return;

    try {
      // The server overwrites every field it is given (and clears the ones left out), so everything is sent.
      await registerBusiness({
        business_name: mode === "edit" ? values.businessName : saved.name,
        category_id: mode === "edit" ? values.categoryId : (saved.category_id as string),
        business_type: typeShown,
        inhouse_referral: inhouseShown,
        inhouse_referral_url: inhouseShown ? values.inhouseReferralUrl : undefined,
        description: values.description || undefined,
        phone: values.phone || undefined,
        website: values.website || undefined,
        address: values.address || undefined,
        city: values.city || undefined,
        state: values.state || undefined,
        country: values.country || undefined,
        hours: mode === "edit" ? hoursShown.map((h) => ({ ...h, open_time: h.open_time ?? "", close_time: h.close_time ?? "" })) : undefined,
      });
      if (photoFile) await uploadBusinessPhoto(saved.id, photoFile);
      else if (photoRemoved) await removeBusinessPhoto(saved.id);
      await completeOnboarding(saved.id);
      // Everything that shows this business is out of date now.
      await queryClient.invalidateQueries({ queryKey: ["my-business-details"] });
      await queryClient.invalidateQueries({ queryKey: ["business-summary"] });
      await queryClient.invalidateQueries({ queryKey: ["business-profile"] });
      await queryClient.invalidateQueries({ queryKey: ["my-business"] });
      queueWelcomeToast(mode === "complete" ? "Profile saved." : "Business updated.");
      router.replace("/dashboard");
    } catch (err) {
      setSubmitError(toPlainMessage(err, "Failed to save your profile. Please try again."));
    }
    },
    // Some text boxes have problems: show the photo / referral / hours problems together with them.
    () => {
      extraChecksFail(form.getValues("inhouseReferralUrl"));
    },
  );

  return {
    form,
    errors: form.formState.errors,
    isSubmitting: form.formState.isSubmitting,
    onSubmit,
    submitError,
    clearError: () => setSubmitError(null),
    isBusiness,
    hasBusiness: Boolean(saved),
    // Wait for the saved details (and the category list) before showing the form: a half-empty form must never be saved.
    isLoading: authLoading || !user || (isBusiness && (existing.isPending || (mode === "edit" && categories.isPending && !categories.isError))),
    loadError: existing.isError ? toPlainMessage(existing.error, "Could not load your business.") : null,
    retry: () => existing.refetch(),
    categories: categories.data ?? [],
    businessType: typeShown,
    setBusinessType,
    inhouse: inhouseShown,
    setInhouse,
    referralUrlError,
    hours: hoursShown,
    updateHour,
    hourErrors,
    photo: currentPhoto,
    photoError,
    choosePhoto,
    removePhoto,
    businessName: saved?.name ?? "",
  };
}
