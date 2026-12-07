"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { queueWelcomeToast } from "@/lib/welcomeToast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { useMyProfile } from "@/hooks/useMyProfile";
import {
  fetchInterestCategories,
  saveAvatarUrl,
  updateMyProfile,
  uploadAvatarFile,
} from "@/lib/api/services/profile.service";
import { toApiFieldMessage } from "@/lib/authRules";
import { toPlainMessage } from "@/lib/errors";

// Same limits as the app (5MB, JPG / PNG / WebP) and the backend.
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Rules for the edit form, matching backend/src/modules/profile/profile.validation.js.
const schema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be 100 characters or fewer"),
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{10,15}$/.test(v), "Phone must be 10–15 digits, numbers only"),
  bio: z.string().max(500, "Bio must be 500 characters or fewer"),
  country: z.string().trim().max(100, "Country must be 100 characters or fewer"),
  state: z.string().trim().max(100, "State must be 100 characters or fewer"),
  city: z.string().trim().max(100, "City must be 100 characters or fewer"),
});
export type EditProfileValues = z.infer<typeof schema>;

// All the logic of the Edit Profile page: loading, the form, the picture, and saving.
export function useEditProfile() {
  const { refreshSession } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, isLoading, error: loadError, retry } = useMyProfile();
  const interestsQuery = useQuery({ queryKey: ["profile-interests"], queryFn: fetchInterestCategories });

  const form = useForm<EditProfileValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: "", phone: "", bio: "", country: "", state: "", city: "" },
  });
  const { reset } = form;

  // null = the person has not touched the interests yet, so the saved ones are shown.
  const [interestChoice, setInterestChoice] = useState<string[] | null>(null);
  const interestIds = interestChoice ?? profile?.interests.map((i) => i.id) ?? [];
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Fill the form once the saved profile arrives (and again after a save, so it shows what is stored).
  const profileKey = profile ? `${profile.profile_id}:${profile.display_name}:${profile.phone}:${profile.bio}:${profile.city}:${profile.state}:${profile.country}` : null;
  useEffect(() => {
    if (!profile) return;
    reset({
      displayName: profile.display_name ?? "",
      phone: profile.phone ?? "",
      bio: profile.bio ?? "",
      country: profile.country ?? "",
      state: profile.state ?? "",
      city: profile.city ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- profileKey stands for the saved values
  }, [profileKey, reset]);

  // Free the browser's preview image when it is replaced or the page closes.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const mutation = useMutation({
    mutationFn: async (values: EditProfileValues) => {
      // The picture is uploaded only on Save, like the app: upload, store its address, then save the fields.
      if (pendingFile) {
        const relativeUrl = await uploadAvatarFile(pendingFile);
        await saveAvatarUrl(relativeUrl);
      }
      await updateMyProfile({
        display_name: values.displayName,
        phone: values.phone,
        bio: values.bio.trim(),
        city: values.city,
        state: values.state,
        country: values.country,
        interest_ids: interestIds,
      });
    },
    onSuccess: async () => {
      setPendingFile(null);
      setPreviewUrl(null);
      // The header and profile page read the name and picture from the session, so load it again.
      await Promise.all([
        refreshSession(),
        queryClient.invalidateQueries({ queryKey: ["my-profile"] }),
      ]);
      setInterestChoice(null);
      // Back to the profile page (like the app), which shows the success message once.
      queueWelcomeToast("Profile updated successfully!");
      router.push("/profile");
    },
    onError: (err) => setSubmitError(toApiFieldMessage(toPlainMessage(err, "Could not save your profile."))),
  });

  // Checks a chosen picture (type and size) and shows it as a preview. Nothing is uploaded until Save.
  function pickPhoto(file: File | null) {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setPhotoError("Unsupported file type. Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setPhotoError("Image is too large. Please choose a file under 5MB.");
      return;
    }
    setPhotoError(null);
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  // Drops the chosen picture and goes back to the saved one.
  function clearPhoto() {
    setPendingFile(null);
    setPreviewUrl(null);
    setPhotoError(null);
  }

  // Adds or removes one interest.
  function toggleInterest(id: string) {
    setInterestChoice((prev) => {
      const current = prev ?? interestIds;
      return current.includes(id) ? current.filter((i) => i !== id) : [...current, id];
    });
  }

  // Runs the checks, then saves.
  const onSubmit = form.handleSubmit((values) => {
    setSubmitError(null);
    mutation.mutate(values);
  });

  return {
    form,
    profile,
    isLoading,
    loadError,
    retry,
    interests: interestsQuery.data ?? [],
    interestsLoading: interestsQuery.isPending,
    interestsError: interestsQuery.isError ? "We couldn't load the list of interests." : null,
    retryInterests: () => interestsQuery.refetch(),
    interestIds,
    toggleInterest,
    previewUrl,
    pendingFile,
    photoError,
    pickPhoto,
    clearPhoto,
    submitError,
    isSaving: mutation.isPending,
    onSubmit,
  };
}
