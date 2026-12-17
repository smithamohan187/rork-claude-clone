"use client";

import Link from "next/link";
import { ArrowLeft, Ban, MessagesSquare, ShieldCheck, Share2, type LucideIcon } from "lucide-react";
import { useCreateBusinessProfile } from "@/hooks/useCreateBusinessProfile";
import { InviteNotice } from "@/components/auth/InviteNotice";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";

// The four selling points of the app's landing screen (same words).
const FEATURES: { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: MessagesSquare,
    title: "Engage Your Real Customers",
    desc: "A new way to have passive or active dialogue, one-to-one or one-to-many, with your real customers — cutting out the noise of social media.",
  },
  {
    icon: Ban,
    title: "No More Spam & Junk",
    desc: "Reach customers directly through personal feed announcements and posts — never lost in junk mail again.",
  },
  {
    icon: ShieldCheck,
    title: "Build Trust & Reputation",
    desc: "Share feedback, ratings, and community intelligence to build lasting trust with every customer.",
  },
  {
    icon: Share2,
    title: "Word of Mouth Power",
    desc: "Leverage the world's most powerful growth method using our unique goodwill and incentivized referrals engine.",
  },
];

const INPUT =
  "h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";

// "Create Business Profile" (web version of app/create-business-profile.tsx): why TouchPoint on one side,
// the short form (name and category) on the other. Customers and business owners both use it.
export function CreateBusinessView() {
  const b = useCreateBusinessProfile();
  const { register } = b.form;

  let card;
  if (b.loadError) card = <SectionError message={b.loadError} onRetry={b.retry} />;
  else if (b.isLoading) card = <SectionLoading label="Loading" />;
  else {
    card = (
      <form method="post" onSubmit={b.onSubmit} noValidate className="flex flex-col gap-4">
        <div>
          <h2 className="text-[22px] font-bold">{b.isEditing ? "Your business" : "Let's get you started"}</h2>
          <p className="text-[13px] text-muted-foreground">
            {b.isEditing ? "Change your business name or category." : "Just the basics for now — you can finish the rest from your dashboard."}
          </p>
        </div>
        {!b.isEditing ? <InviteNotice page="business-sign-up" /> : null}

        <div>
          <label htmlFor="cb-name" className="mb-1 block text-[13px] font-semibold">Business Name *</label>
          <input
            id="cb-name"
            placeholder="e.g. Rivera Coffee Co."
            autoComplete="organization"
            aria-invalid={b.errors.businessName ? true : undefined}
            aria-describedby={b.errors.businessName ? "cb-name-error" : undefined}
            className={INPUT}
            {...register("businessName", { onChange: b.clearError })}
          />
          {b.errors.businessName ? <p id="cb-name-error" role="alert" className="mt-1 text-[13px] text-destructive">{b.errors.businessName.message}</p> : null}
        </div>

        <div>
          <label htmlFor="cb-category" className="mb-1 block text-[13px] font-semibold">Category *</label>
          {b.categories.hasFailed ? (
            <p role="alert" className="text-[13px] text-destructive">
              Could not load the categories.{" "}
              <button type="button" onClick={b.categories.retry} className="cursor-pointer font-semibold underline">Try again</button>
            </p>
          ) : (
            <select
              id="cb-category"
              disabled={b.categories.isLoading}
              aria-invalid={b.errors.categoryId ? true : undefined}
              aria-describedby={b.errors.categoryId ? "cb-category-error" : undefined}
              className={`${INPUT} cursor-pointer`}
              {...register("categoryId", { onChange: b.clearError })}
            >
              <option value="">{b.categories.isLoading ? "Loading categories…" : "Select a category"}</option>
              {b.categories.options.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          {b.errors.categoryId ? <p id="cb-category-error" role="alert" className="mt-1 text-[13px] text-destructive">{b.errors.categoryId.message}</p> : null}
        </div>

        {b.submitError ? <p role="alert" className="rounded-xl bg-error-tint px-3.5 py-2.5 text-[13px] text-destructive">{b.submitError}</p> : null}
        <button
          type="submit"
          disabled={b.isSubmitting}
          className="min-h-12 cursor-pointer rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {b.isSubmitting ? "Saving…" : b.isEditing ? "Save Business" : "Create Business"}
        </button>
      </form>
    );
  }

  // Phones: headline, then the form, then the selling points. Desktop: the headline and selling points
  // on the left, the form on the right.
  return (
    <main className="mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 content-start gap-6 px-4 py-6 md:px-6 md:py-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-8">
      <section aria-labelledby="cb-heading" className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
        <Link
          href="/feed"
          aria-label="Back"
          className="flex size-11 items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="rounded-[20px] bg-brand-dark p-6 text-white md:p-8">
          <p className="mb-2 text-[12px] font-bold tracking-[1.5px] text-white/70">FOR BUSINESSES</p>
          <h1 id="cb-heading" className="text-[28px] leading-9 font-bold md:text-[34px] md:leading-[42px]">Grow Your Business with Real Connections</h1>
          <p className="mt-3 max-w-[520px] text-[15px] text-white/85">
            Join TouchPoint and turn every customer into a loyal advocate — no noise, no spam, just results.
          </p>
        </div>
      </section>

      <section aria-label="Business details" className="self-start rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-7 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {card}
      </section>

      <section aria-labelledby="cb-why" className="lg:col-start-1 lg:row-start-2">
        <h2 id="cb-why" className="mb-3 text-[18px] font-bold">Why Businesses Love TouchPoint</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex gap-3 rounded-[20px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-green text-brand-dark">
                <f.icon size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold">{f.title}</span>
                <span className="block text-[13px] leading-[19px] text-muted-foreground">{f.desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
