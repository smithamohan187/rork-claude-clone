"use client";

import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { OFFER_TYPES, useOfferForm, type OfferErrors, type OfferValues } from "@/hooks/useOfferForm";
import { ComposerTabs } from "@/components/posts/ComposerTabs";
import { PhotoPicker } from "@/components/media/PhotoPicker";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";

const INPUT =
  "h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";
const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const HEADING = "mb-3 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-[13px] font-semibold">{label}</label>
      {children}
      {hint && !error ? <p className="mt-1 text-[12px] text-muted-foreground">{hint}</p> : null}
      {error ? <p id={`${id}-error`} role="alert" className="mt-1 text-[13px] text-destructive">{error}</p> : null}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${checked ? "bg-primary" : "bg-[#D6D3E0]"}`}>
      <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

// "Create Offer" and "Edit Offer" (web version of the Offer tab of app/create-post.tsx and app/edit-offer/[id].tsx).
export function OfferForm({ mode, offerId }: { mode: "create" | "edit"; offerId?: string }) {
  const f = useOfferForm(mode, offerId);
  const create = mode === "create";
  const { v, errors: e, set } = f;
  const err = (k: keyof OfferErrors) => e[k];
  const bind = <K extends keyof OfferValues>(k: K) => ({ value: v[k] as string, onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, ev.target.value as OfferValues[K]) });

  let body;
  if (f.loadError) body = <SectionError message={f.loadError} onRetry={f.retry} />;
  else if (f.isLoading || !f.isBusiness) body = <SectionLoading label={create ? "Loading" : "Loading your offer"} />;
  else {
    body = (
      <form method="post" noValidate onSubmit={(ev) => { ev.preventDefault(); void f.save(); }} className="flex flex-col gap-6">
        {create ? <ComposerTabs current="offer" /> : null}

        <section className={CARD} aria-labelledby="of-type">
          <h2 id="of-type" className={HEADING}>Offer type</h2>
          <div role="radiogroup" aria-labelledby="of-type" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {OFFER_TYPES.map((t) => {
              const selected = v.offerType === t.value;
              return (
                <button key={t.value} type="button" role="radio" aria-checked={selected} onClick={() => set("offerType", t.value)} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 px-4 text-[15px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green text-brand-dark" : "border-hairline bg-white hover:bg-input-fill"}`}>
                  {t.label}
                </button>
              );
            })}
          </div>
          {v.offerType === "discount" ? (
            <div className="mt-4 max-w-[220px]">
              <Field id="of-discount" label="Discount % *" error={err("discount")}>
                <input id="of-discount" inputMode="numeric" placeholder="e.g. 20" aria-invalid={e.discount ? true : undefined} className={INPUT} {...bind("discount")} />
              </Field>
            </div>
          ) : null}
        </section>

        <section className={CARD} aria-labelledby="of-info">
          <h2 id="of-info" className={HEADING}>Details</h2>
          <div className="flex flex-col gap-4">
            <Field id="of-title" label="Title *" error={err("title")}>
              <input id="of-title" maxLength={100} placeholder="e.g. Weekend Coffee Special" aria-invalid={e.title ? true : undefined} className={INPUT} {...bind("title")} />
            </Field>
            <Field id="of-desc" label="Description *" error={err("description")} hint={`${v.description.length}/500`}>
              <textarea id="of-desc" rows={4} maxLength={500} placeholder="Tell customers what this offer is about" aria-invalid={e.description ? true : undefined} className={`${INPUT} h-auto resize-y py-2.5`} {...bind("description")} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="of-start" label="Valid From *" error={err("startDate")}>
                <input id="of-start" type="date" aria-invalid={e.startDate ? true : undefined} className={INPUT} {...bind("startDate")} />
              </Field>
              <Field id="of-end" label="Valid Until *" error={err("endDate")} hint="The offer stays live until the end of this day.">
                <input id="of-end" type="date" min={v.startDate || undefined} aria-invalid={e.endDate ? true : undefined} className={INPUT} {...bind("endDate")} />
              </Field>
            </div>
            <Field id="of-terms" label="Terms & Conditions (Optional)">
              <textarea id="of-terms" rows={3} className={`${INPUT} h-auto resize-y py-2.5`} {...bind("terms")} />
            </Field>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className={CARD} aria-labelledby="of-more">
            <h2 id="of-more" className={HEADING}>Extras</h2>
            <div className="flex flex-col gap-4">
              <Field id="of-max" label="Max Redemptions (Optional)" error={err("maxRedemptions")}>
                <input id="of-max" inputMode="numeric" aria-invalid={e.maxRedemptions ? true : undefined} className={INPUT} {...bind("maxRedemptions")} />
              </Field>
              <Field id="of-price" label="Original Price (Optional)" error={err("originalPrice")}>
                <input id="of-price" inputMode="decimal" aria-invalid={e.originalPrice ? true : undefined} className={INPUT} {...bind("originalPrice")} />
              </Field>
              <Field id="of-tags" label="Tags (comma separated)">
                <input id="of-tags" placeholder="Weekend, Members Only, Limited Time" className={INPUT} {...bind("tags")} />
              </Field>
              <Field id="of-promo" label="Promo Code (Optional)">
                <input id="of-promo" maxLength={50} autoCapitalize="characters" className={INPUT} {...bind("promoCode")} />
              </Field>
            </div>
          </section>

          <section className={CARD} aria-labelledby="of-vis">
            <h2 id="of-vis" className={HEADING}>Visibility</h2>
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold">Active</p>
                  <p className="text-[13px] text-muted-foreground">{v.isActive ? "Offer is visible to subscribers" : "Offer is saved as draft"}</p>
                </div>
                <Switch checked={v.isActive} onChange={(x) => set("isActive", x)} label="Offer is active" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-[15px] font-semibold">Mark as Hot</p>
                <Switch checked={v.isHot} onChange={(x) => set("isHot", x)} label="Mark as hot" />
              </div>
            </div>
          </section>
        </div>

        <section className={CARD} aria-labelledby="of-photo">
          <h2 id="of-photo" className={HEADING}>Photo (optional)</h2>
          <PhotoPicker imageUrl={v.imageUrl} onChoose={(url) => set("imageUrl", url)} allowStock={false} />
        </section>

        {Object.values(e).some(Boolean) ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">Please fix the highlighted fields.</p> : null}
        {f.submitError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{f.submitError}</p> : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href="/business/content?tab=offers" className="flex min-h-12 cursor-pointer items-center rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">Cancel</Link>
          <button type="submit" disabled={f.saving} className="flex min-h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60">
            {f.saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
            {f.saving ? "Saving…" : f.saveLabel}
          </button>
        </div>
      </form>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/business/content?tab=offers" aria-label="Back" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{create ? "Create Offer" : "Edit Offer"}</h1>
      </div>
      {body}
    </main>
  );
}
