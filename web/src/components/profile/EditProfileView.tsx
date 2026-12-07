"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, LoaderCircle, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useEditProfile } from "@/hooks/useEditProfile";
import { resolveMediaUrl } from "@/lib/api/client";
import { AuthField } from "@/components/auth/AuthField";
import { FieldLabel, FormError, FormSection } from "@/components/auth/FormParts";
import { SectionError } from "@/components/business-profile/parts";
import { Avatar } from "@/components/detail/Avatar";

// "Edit Profile" (web version of app/my-profile.tsx): photo, personal details, location and interests.
// Email changes and verification are not part of this screen in the app either.
// A business account has no personal details to edit here (the app edits the business elsewhere), so it goes back to /profile.
export function EditProfileView() {
  const router = useRouter();
  const { user } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const fileInput = useRef<HTMLInputElement>(null);
  const e = useEditProfile();
  const { register, formState } = e.form;
  const errors = formState.errors;

  useEffect(() => {
    if (isBusiness) router.replace("/profile");
  }, [isBusiness, router]);

  if (!user || isBusiness) return <EditSkeleton />;

  const shownPhoto = e.previewUrl ?? resolveMediaUrl(e.profile?.avatar_url ?? user.avatar_url);
  const nameForAvatar = e.form.watch("displayName") || user.display_name;

  return (
    <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to My Profile"
          className="flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={22} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Edit Profile</h1>
      </div>

      {e.isLoading ? (
        <EditSkeleton inner />
      ) : e.loadError ? (
        <SectionError message={e.loadError} onRetry={e.retry} />
      ) : (
        <form
          method="post"
          onSubmit={e.onSubmit}
          noValidate
          className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-8"
        >
          {/* Photo */}
          <section className="flex flex-col items-center gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-center">
            <div className="relative">
              <Avatar name={nameForAvatar} url={shownPhoto} size={96} />
              {e.isSaving && e.pendingFile ? (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white">
                  <LoaderCircle aria-hidden className="size-6 animate-spin" />
                </span>
              ) : null}
            </div>
            <div className="flex min-w-0 flex-col items-center gap-2 sm:items-start">
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-4 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  <Camera size={16} aria-hidden />
                  {shownPhoto ? "Change photo" : "Add photo"}
                </button>
                {e.pendingFile ? (
                  <button
                    type="button"
                    onClick={() => {
                      e.clearPhoto();
                      if (fileInput.current) fileInput.current.value = "";
                    }}
                    className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-muted-foreground outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
                  >
                    <X size={16} aria-hidden />
                    Undo
                  </button>
                ) : null}
              </div>
              <input
                ref={fileInput}
                id="profile-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Choose a profile photo"
                onChange={(ev) => {
                  e.pickPhoto(ev.target.files?.[0] ?? null);
                  ev.target.value = "";
                }}
              />
              <p className="text-center text-xs text-muted-foreground sm:text-left">
                {e.pendingFile ? `${e.pendingFile.name}: it is saved when you press Save Changes.` : "JPG, PNG or WebP, up to 5MB."}
              </p>
              {e.photoError ? (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {e.photoError}
                </p>
              ) : null}
            </div>
          </section>

          <div className="mt-6 flex flex-col gap-6">
            <FormSection title="Personal information">
              <AuthField
                id="profile-name"
                label={<FieldLabel text="Full Name" />}
                placeholder="John Doe"
                aria-required
                autoComplete="name"
                maxLength={100}
                error={errors.displayName?.message}
                {...register("displayName")}
              />
              <AuthField
                id="profile-phone"
                label={<FieldLabel text="Phone Number" optional />}
                placeholder="9876543210"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                error={errors.phone?.message}
                {...register("phone")}
              />
              <div className="md:col-span-2">
                <div className="mb-3.5">
                  <label htmlFor="profile-bio" className="mb-2 block text-[13px] font-semibold">
                    <FieldLabel text="Bio" optional />
                  </label>
                  <div
                    className={`rounded-[12px] border-2 bg-input-fill transition-colors md:rounded-[8px] ${
                      errors.bio ? "border-destructive" : "border-transparent focus-within:border-primary"
                    }`}
                  >
                    <textarea
                      id="profile-bio"
                      rows={3}
                      maxLength={500}
                      aria-invalid={errors.bio ? true : undefined}
                      aria-describedby="profile-bio-hint"
                      className="min-h-24 w-full resize-y rounded-[10px] bg-transparent px-4 py-3 text-base outline-none placeholder:text-placeholder sm:text-[15px]"
                      {...register("bio")}
                    />
                  </div>
                  {errors.bio ? (
                    <p role="alert" className="mt-1.5 pl-1 text-xs font-medium text-destructive">
                      {errors.bio.message}
                    </p>
                  ) : null}
                  <p id="profile-bio-hint" className="mt-1.5 pl-0.5 text-xs text-muted-foreground">
                    Up to 500 characters.
                  </p>
                </div>
              </div>
            </FormSection>

            <FormSection title="Location">
              <AuthField
                id="profile-country"
                label={<FieldLabel text="Country" optional />}
                autoComplete="country-name"
                maxLength={100}
                error={errors.country?.message}
                {...register("country")}
              />
              <AuthField
                id="profile-state"
                label={<FieldLabel text="State" optional />}
                autoComplete="address-level1"
                maxLength={100}
                error={errors.state?.message}
                {...register("state")}
              />
              <AuthField
                id="profile-city"
                label={<FieldLabel text="City" optional />}
                autoComplete="address-level2"
                maxLength={100}
                error={errors.city?.message}
                {...register("city")}
              />
            </FormSection>

            <section>
              <h2 className="mb-1 text-[11px] font-semibold tracking-[1.1px] text-brand-dark/55 uppercase">Areas of interest</h2>
              <p className="mb-3 text-xs text-muted-foreground">Select topics you&apos;re interested in</p>
              {e.interestsLoading ? (
                <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
                  Loading interests…
                </p>
              ) : e.interestsError ? (
                <p role="alert" className="text-xs text-muted-foreground">
                  {e.interestsError}{" "}
                  <button type="button" onClick={e.retryInterests} className="cursor-pointer font-semibold text-brand-dark hover:underline">
                    Try again
                  </button>
                </p>
              ) : e.interests.length === 0 ? (
                <p className="text-xs text-muted-foreground">There are no interests to choose from yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {e.interests.map((c) => {
                    const on = e.interestIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => e.toggleInterest(c.id)}
                        className={`min-h-10 cursor-pointer rounded-full border-[1.5px] px-3.5 py-2 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                          on
                            ? "border-brand-dark bg-brand-dark text-white"
                            : "border-chip-border bg-chip-fill text-muted-foreground hover:border-brand-dark"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="mt-8 border-t border-hairline pt-5">
            <FormError message={e.submitError} />
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href="/profile"
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-[15px] font-semibold text-muted-foreground outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                Back to My Profile
              </Link>
              <button
                type="submit"
                disabled={e.isSaving}
                className="flex h-12 min-w-48 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-60"
              >
                {e.isSaving ? (
                  <>
                    <LoaderCircle aria-hidden className="size-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </main>
  );
}

// Grey shapes while the form loads (`inner` = just the card, without the page frame).
function EditSkeleton({ inner = false }: { inner?: boolean }) {
  const card = (
    <div role="status" aria-label="Loading your profile" className="flex animate-pulse flex-col gap-5 rounded-[20px] bg-white p-8 ring-1 ring-hairline">
      <div className="size-24 rounded-full bg-input-fill" />
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-12 rounded-[10px] bg-input-fill" />
        ))}
      </div>
      <div className="h-24 rounded-[10px] bg-input-fill" />
    </div>
  );
  return inner ? card : <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-6 md:px-6 md:py-8">{card}</main>;
}
