"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Camera, Check, ImagePlus, X } from "lucide-react";
import { DAY_LABELS, DAY_ORDER, useBusinessProfileForm, type ProfileFormMode } from "@/hooks/useBusinessProfileForm";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";

const INPUT =
  "h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";
const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";

// A labelled box with its error underneath.
function Field({ id, label, required, error, hint, children }: { id: string; label: string; required?: boolean; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">
        {label}
        {required ? <span aria-hidden> *</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-[12px] text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-[13px] text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// Same switch look as the other toggles on the site.
function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${checked ? "bg-primary" : "bg-[#D6D3E0]"}`}
    >
      <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

// "Finish your business profile" (mode "complete", from the dashboard checklist) and "Edit Business" (mode "edit")
// (web version of app/business-complete-profile.tsx and app/edit-business.tsx). Only business accounts use them.
export function BusinessProfileForm({ mode }: { mode: ProfileFormMode }) {
  const router = useRouter();
  const f = useBusinessProfileForm(mode);
  const { register } = f.form;
  const fileInput = useRef<HTMLInputElement>(null);
  const complete = mode === "complete";

  // Customers have no business profile to edit.
  useEffect(() => {
    if (!f.isLoading && !f.isBusiness) router.replace("/feed");
  }, [f.isLoading, f.isBusiness, router]);

  const title = complete ? "Finish your business profile" : "Edit Business";
  const e = f.errors;

  let body;
  if (f.loadError) body = <SectionError message={f.loadError} onRetry={f.retry} />;
  else if (f.isLoading || !f.isBusiness) body = <SectionLoading label="Loading your business" />;
  else if (!f.hasBusiness) {
    body = (
      <EmptyBox title="You don't have a business yet" hint="Create your business first, then come back here to finish its profile." />
    );
  } else {
    body = (
      <form method="post" onSubmit={f.onSubmit} noValidate className="flex flex-col gap-6" onChange={f.clearError}>
        {complete ? (
          <p className="text-[14px] text-muted-foreground">
            A few more details help customers find and trust your business. This unlocks posting offers, events, and inviting customers once combined with starting your Stripe trial.
          </p>
        ) : null}

        {!complete ? (
          <section className={CARD} aria-labelledby="pf-info">
            <h2 id="pf-info" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Business info</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field id="pf-name" label="Business Name" required error={e.businessName?.message}>
                <input id="pf-name" aria-invalid={e.businessName ? true : undefined} className={INPUT} {...register("businessName")} />
              </Field>
              <Field id="pf-category" label="Category" required error={e.categoryId?.message}>
                <select id="pf-category" aria-invalid={e.categoryId ? true : undefined} className={`${INPUT} cursor-pointer`} {...register("categoryId")}>
                  <option value="">Select a category</option>
                  {f.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>
            </div>
          </section>
        ) : null}

        <section className={CARD} aria-labelledby="pf-type">
          <h2 id="pf-type" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Business type</h2>
          <div role="radiogroup" aria-labelledby="pf-type" className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(["goodwill", "incentivised"] as const).map((t) => {
              const selected = f.businessType === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => f.setBusinessType(t)}
                  className={`flex cursor-pointer flex-col gap-1.5 rounded-2xl border-2 p-4 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green" : "border-hairline bg-white hover:bg-input-fill"}`}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-[16px] font-bold">{t === "goodwill" ? "Goodwill" : "Incentivised Referrals"}</span>
                    <span aria-hidden className={`flex size-5 items-center justify-center rounded-full border-2 ${selected ? "border-brand-dark bg-brand-dark text-white" : "border-placeholder"}`}>
                      {selected ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                  </span>
                  <span className="text-[13px] leading-[19px] text-muted-foreground">
                    {t === "goodwill"
                      ? "Post offers and events and build loyalty through genuine connection — no points or rewards system."
                      : "Reward customers with points, tiers, and a redeemable rewards catalog to drive repeat visits."}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className={CARD} aria-labelledby="pf-photo">
          <h2 id="pf-photo" className="mb-1 flex items-center gap-2 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">
            <ImagePlus size={16} aria-hidden /> Photo{complete ? " *" : ""}
          </h2>
          <p className="mb-3 text-[13px] text-muted-foreground">Used as your business&apos;s logo and cover photo. A square picture (JPG, PNG or WebP, up to 10MB) works best.</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Choose a business photo"
            onChange={(ev) => {
              f.choosePhoto(ev.target.files?.[0] ?? null);
              ev.target.value = "";
            }}
          />
          {f.photo ? (
            <div className="flex flex-wrap items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview or a backend-hosted picture */}
              <img src={f.photo} alt="Your business photo" className="size-28 rounded-2xl object-cover ring-1 ring-hairline" />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileInput.current?.click()} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
                  <Camera size={16} aria-hidden /> Change photo
                </button>
                {!complete ? (
                  <button type="button" onClick={f.removePhoto} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-destructive outline-none hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30">
                    <X size={16} aria-hidden /> Remove
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className={`flex min-h-[132px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed bg-input-fill text-muted-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 ${f.photoError ? "border-destructive" : "border-placeholder"}`}
            >
              <Camera size={22} aria-hidden />
              <span className="text-[14px] font-semibold text-foreground">Choose a photo</span>
              <span className="text-[12px]">Used as your logo and cover photo</span>
            </button>
          )}
          {f.photoError ? <p role="alert" className="mt-2 text-[13px] text-destructive">{f.photoError}</p> : null}
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className={CARD} aria-labelledby="pf-about">
            <h2 id="pf-about" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">About &amp; contact</h2>
            <div className="flex flex-col gap-4">
              <Field id="pf-desc" label="Description" error={e.description?.message} hint="Up to 500 characters">
                <textarea
                  id="pf-desc"
                  rows={4}
                  placeholder="Tell customers what makes your business special"
                  aria-invalid={e.description ? true : undefined}
                  className="w-full resize-y rounded-xl bg-input-fill px-3.5 py-2.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60"
                  {...register("description")}
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field id="pf-phone" label="Phone" error={e.phone?.message}>
                  <input id="pf-phone" type="tel" inputMode="tel" placeholder="+91 98765 43210" aria-invalid={e.phone ? true : undefined} className={INPUT} {...register("phone")} />
                </Field>
                <Field id="pf-web" label="Website" error={e.website?.message}>
                  <input id="pf-web" type="url" inputMode="url" placeholder="https://yourbusiness.com" autoCapitalize="none" aria-invalid={e.website ? true : undefined} className={INPUT} {...register("website")} />
                </Field>
              </div>
            </div>
          </section>

          <section className={CARD} aria-labelledby="pf-ref">
            <h2 id="pf-ref" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Referral program</h2>
            <div className="flex items-center justify-between gap-4">
              <span id="pf-ref-label" className="text-[15px] font-semibold">Use Your In-House Referral Program</span>
              <Switch checked={f.inhouse} onChange={f.setInhouse} label="Use your in-house referral program" />
            </div>
            <p className="mt-2 text-[13px] leading-[19px] text-muted-foreground">
              {f.inhouse
                ? "Members tapping Share on your content will be sent to your own website instead of the TouchPoint share sheet."
                : "By default, members share your content through the TouchPoint referral program and both parties earn points automatically."}
            </p>
            {f.inhouse ? (
              <div className="mt-4">
                <Field id="pf-refurl" label="Your In-House Referral URL" required error={f.referralUrlError ?? undefined}>
                  <input id="pf-refurl" type="url" inputMode="url" placeholder="https://yourbusiness.com/refer" autoCapitalize="none" aria-invalid={f.referralUrlError ? true : undefined} className={INPUT} {...register("inhouseReferralUrl")} />
                </Field>
              </div>
            ) : null}
          </section>
        </div>

        <section className={CARD} aria-labelledby="pf-loc">
          <h2 id="pf-loc" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Location</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field id="pf-address" label="Address" required={complete} error={e.address?.message}>
                <input id="pf-address" autoComplete="street-address" placeholder="Street address" aria-invalid={e.address ? true : undefined} className={INPUT} {...register("address")} />
              </Field>
            </div>
            <Field id="pf-city" label="City" required={complete} error={e.city?.message}>
              <input id="pf-city" aria-invalid={e.city ? true : undefined} className={INPUT} {...register("city")} />
            </Field>
            <Field id="pf-state" label="State" required={complete} error={e.state?.message}>
              <input id="pf-state" aria-invalid={e.state ? true : undefined} className={INPUT} {...register("state")} />
            </Field>
            <Field id="pf-country" label="Country" required={complete} error={e.country?.message}>
              <input id="pf-country" autoComplete="country-name" aria-invalid={e.country ? true : undefined} className={INPUT} {...register("country")} />
            </Field>
          </div>
        </section>

        {!complete ? (
          <section className={CARD} aria-labelledby="pf-hours">
            <h2 id="pf-hours" className="mb-4 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Opening hours</h2>
            <ul className="divide-y divide-hairline">
              {DAY_ORDER.map((day) => {
                const h = f.hours.find((x) => x.day_of_week === day)!;
                const err = f.hourErrors[day];
                return (
                  <li key={day} className="py-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-24 text-[15px] font-semibold">{DAY_LABELS[day]}</span>
                      <Switch checked={!h.is_closed} onChange={(open) => f.updateHour(day, { is_closed: !open })} label={`${DAY_LABELS[day]} is open`} />
                      {h.is_closed ? (
                        <span className="text-[14px] text-muted-foreground">Closed</span>
                      ) : (
                        <span className="flex w-full items-center gap-2 sm:w-auto">
                          <input type="time" aria-label={`${DAY_LABELS[day]} opens at`} value={h.open_time ?? ""} onChange={(ev) => f.updateHour(day, { open_time: ev.target.value })} className={`${INPUT} min-w-0 flex-1 sm:w-[10rem] sm:flex-none`} />
                          <span aria-hidden>–</span>
                          <input type="time" aria-label={`${DAY_LABELS[day]} closes at`} value={h.close_time ?? ""} onChange={(ev) => f.updateHour(day, { close_time: ev.target.value })} className={`${INPUT} min-w-0 flex-1 sm:w-[10rem] sm:flex-none`} />
                        </span>
                      )}
                    </div>
                    {err ? <p role="alert" className="mt-1 text-[13px] text-destructive">{err}</p> : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {complete && Object.keys(e).length > 0 ? (
          <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">Please fill in the required fields marked *.</p>
        ) : null}
        {f.submitError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{f.submitError}</p> : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href="/dashboard" className="flex min-h-12 cursor-pointer items-center rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={f.isSubmitting}
            className="min-h-12 min-w-[200px] cursor-pointer rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {f.isSubmitting ? "Saving…" : complete ? "Save & Continue" : "Save Changes"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to your dashboard"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{title}</h1>
          {f.businessName ? <p className="text-[13px] text-muted-foreground">{f.businessName}</p> : null}
        </div>
      </div>
      {body}
    </main>
  );
}
