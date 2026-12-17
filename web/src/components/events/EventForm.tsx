"use client";

import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { EVENT_CATEGORIES, EVENT_TYPES, useEventForm, type EventValues } from "@/hooks/useEventForm";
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

// "Create Event" and "Edit Event" (web version of the Event tab of app/create-post.tsx and app/edit-event/[id].tsx).
export function EventForm({ mode, eventId }: { mode: "create" | "edit"; eventId?: string }) {
  const f = useEventForm(mode, eventId);
  const create = mode === "create";
  const { v, errors: e, set } = f;
  const bind = <K extends keyof EventValues>(k: K) => ({ value: v[k] as string, onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, ev.target.value as EventValues[K]) });

  let body;
  if (f.loadError) body = <SectionError message={f.loadError} onRetry={f.retry} />;
  else if (f.isLoading || !f.isBusiness) body = <SectionLoading label={create ? "Loading" : "Loading your event"} />;
  else {
    body = (
      <form method="post" noValidate onSubmit={(ev) => { ev.preventDefault(); void f.save(); }} className="flex flex-col gap-6">
        {create ? <ComposerTabs current="event" /> : null}

        <section className={CARD} aria-labelledby="ev-info">
          <h2 id="ev-info" className={HEADING}>Details</h2>
          <div className="flex flex-col gap-4">
            <Field id="ev-title" label="Title *" error={e.title}>
              <input id="ev-title" maxLength={200} placeholder="e.g. Grand Opening Celebration" aria-invalid={e.title ? true : undefined} className={INPUT} {...bind("title")} />
            </Field>
            <Field id="ev-desc" label="Description" hint={`${v.description.length}/2000`}>
              <textarea id="ev-desc" rows={4} maxLength={2000} placeholder="Tell attendees what to expect…" className={`${INPUT} h-auto resize-y py-2.5`} {...bind("description")} />
            </Field>
            <Field id="ev-loc" label="Location">
              <input id="ev-loc" maxLength={500} placeholder="Venue name or address" className={INPUT} {...bind("location")} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="ev-start" label="Starts *" error={e.startsAt}>
                <input id="ev-start" type="datetime-local" aria-invalid={e.startsAt ? true : undefined} className={INPUT} {...bind("startsAt")} />
              </Field>
              <Field id="ev-end" label="Ends (optional)" error={e.endsAt}>
                <input id="ev-end" type="datetime-local" min={v.startsAt || undefined} aria-invalid={e.endsAt ? true : undefined} className={INPUT} {...bind("endsAt")} />
              </Field>
            </div>
          </div>
        </section>

        <section className={CARD} aria-labelledby="ev-cat">
          <h2 id="ev-cat" className={HEADING}>Category</h2>
          <div role="radiogroup" aria-labelledby="ev-cat" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {EVENT_CATEGORIES.map((c) => {
              const selected = v.category === c.value;
              return (
                <button key={c.value} type="button" role="radio" aria-checked={selected} onClick={() => set("category", c.value)} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-3 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green text-brand-dark" : "border-hairline bg-white hover:bg-input-fill"}`}>
                  <span aria-hidden>{c.emoji}</span> {c.label}
                </button>
              );
            })}
          </div>
          <h2 id="ev-type" className={`${HEADING} mt-6`}>Event type</h2>
          <div role="radiogroup" aria-labelledby="ev-type" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {EVENT_TYPES.map((t) => {
              const selected = v.eventType === t;
              return (
                <button key={t} type="button" role="radio" aria-checked={selected} onClick={() => set("eventType", t)} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border-2 px-4 text-[15px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green text-brand-dark" : "border-hairline bg-white hover:bg-input-fill"}`}>
                  {t}
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <section className={CARD} aria-labelledby="ev-price">
            <h2 id="ev-price" className={HEADING}>Tickets &amp; highlights</h2>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-[15px] font-semibold">Free Event</p>
                <Switch checked={v.isFree} onChange={(x) => set("isFree", x)} label="Free event" />
              </div>
              {!v.isFree ? (
                <Field id="ev-priceval" label="Ticket Price">
                  <input id="ev-priceval" maxLength={50} placeholder="e.g. £15" className={INPUT} {...bind("price")} />
                </Field>
              ) : null}
              <div className="flex items-center justify-between gap-4">
                <p className="text-[15px] font-semibold">Mark as Hot</p>
                <Switch checked={v.isHot} onChange={(x) => set("isHot", x)} label="Mark as hot" />
              </div>
            </div>
          </section>
          <section className={CARD} aria-labelledby="ev-tags">
            <h2 id="ev-tags" className={HEADING}>Tags</h2>
            <Field id="ev-tagsinput" label="Tags (comma separated)">
              <input id="ev-tagsinput" placeholder="Food, Live Music, Outdoor" className={INPUT} {...bind("tags")} />
            </Field>
          </section>
        </div>

        <section className={CARD} aria-labelledby="ev-photo">
          <h2 id="ev-photo" className={HEADING}>Photo (optional)</h2>
          <PhotoPicker imageUrl={v.imageUrl} onChoose={(url) => set("imageUrl", url)} allowStock={false} />
        </section>

        {Object.values(e).some(Boolean) ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">Please fix the highlighted fields.</p> : null}
        {f.submitError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{f.submitError}</p> : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link href="/business/content?tab=events" className="flex min-h-12 cursor-pointer items-center rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">Cancel</Link>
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
        <Link href="/business/content?tab=events" aria-label="Back" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{create ? "Create Event" : "Edit Event"}</h1>
      </div>
      {body}
    </main>
  );
}
