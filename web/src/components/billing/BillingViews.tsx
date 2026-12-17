"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, CreditCard, Info, Loader2 } from "lucide-react";
import { useBilling } from "@/hooks/useBilling";
import type { BusinessSubscription, SubscriptionPlan } from "@/lib/api/services/billing.service";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";

const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const PRIMARY_BTN =
  "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

// "£30.00/mo" (the plans are stored in cents).
function priceText(plan: SubscriptionPlan): string {
  return plan.price_cents ? `£${(plan.price_cents / 100).toFixed(2)}/mo` : "Custom";
}

function dateText(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function limitText(n: number | null | undefined, noun: string): string {
  return n == null ? `Unlimited ${noun}` : `Up to ${n.toLocaleString()} ${noun}`;
}

// What each plan includes, in plain words.
function planPoints(plan: SubscriptionPlan): string[] {
  const points = [limitText(plan.max_subscribers, "subscribers"), limitText(plan.max_offers, "offers"), limitText(plan.max_events, "events")];
  if (plan.can_broadcast) points.push("Broadcast messages to your subscribers");
  if (plan.can_run_rewards) points.push("Points and rewards programme");
  if (plan.priority_listing) points.push("Priority listing");
  return points;
}

// The "current plan" box with its Trial / Active badge.
function CurrentPlanCard({ subscription }: { subscription: BusinessSubscription }) {
  const trial = subscription.status === "trial";
  return (
    <div className={`${CARD} flex flex-wrap items-center gap-4`}>
      <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-dark/10 text-brand-dark">
        <CreditCard size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium tracking-[0.3px] text-muted-foreground uppercase">Current plan</p>
        <p className="text-[18px] font-bold">{subscription.plan_name}</p>
        {subscription.current_period_end ? (
          <p className="text-[13px] text-muted-foreground">
            {trial
              ? `You're in your free trial — your card will be charged on ${dateText(subscription.current_period_end)}`
              : `Renews ${dateText(subscription.current_period_end)}`}
          </p>
        ) : null}
      </div>
      <span className={`rounded-lg px-3 py-1.5 text-[12px] font-bold capitalize ${trial ? "bg-brand-dark/10 text-brand-dark" : "bg-light-green text-brand-dark"}`}>
        {trial ? "Trial" : subscription.status}
      </span>
    </div>
  );
}

// The plans, one card each, with a button that sends the person to Stripe.
function PlanGrid({ plans, buttonLabel, startingPlanId, onChoose, showTrialNote }: {
  plans: SubscriptionPlan[];
  buttonLabel: string;
  startingPlanId: string | null;
  onChoose: (planId: string) => void;
  showTrialNote: boolean;
}) {
  const busy = startingPlanId !== null;
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {plans.map((plan) => (
        <li key={plan.id} className={`${CARD} flex flex-col`}>
          <h3 className="text-[17px] font-bold">{plan.name}</h3>
          <p className="mt-1 text-[24px] font-bold text-brand-dark">{priceText(plan)}</p>
          {showTrialNote ? <p className="text-[13px] text-muted-foreground">after a 30-day free trial</p> : null}
          <ul className="mt-4 flex flex-1 flex-col gap-2">
            {planPoints(plan).map((p) => (
              <li key={p} className="flex items-start gap-2 text-[14px]">
                <Check size={16} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <button type="button" disabled={busy} onClick={() => onChoose(plan.id)} className={`${PRIMARY_BTN} mt-5`}>
            {startingPlanId === plan.id ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden /> Opening Stripe…
              </>
            ) : (
              buttonLabel
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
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
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">{title}</h1>
      </div>
      {children}
    </main>
  );
}

// Shared by both pages: customers have no plan, so they are sent to the feed.
function useBusinessOnly(b: ReturnType<typeof useBilling>) {
  const router = useRouter();
  useEffect(() => {
    if (!b.authLoading && !b.isBusiness && b.isLoading === false) router.replace("/feed");
  }, [b.authLoading, b.isBusiness, b.isLoading, router]);
}

// "Start your Stripe trial" (dashboard checklist step; web version of app/business-start-trial.tsx).
export function StartTrialView() {
  const b = useBilling();
  useBusinessOnly(b);

  let body;
  if (b.loadError) body = <SectionError message={b.loadError} onRetry={b.retry} />;
  else if (b.isLoading || !b.isBusiness) body = <SectionLoading label="Loading plans" />;
  else if (b.isLive && b.subscription) {
    body = (
      <>
        <CurrentPlanCard subscription={b.subscription} />
        <Link href="/dashboard" className={PRIMARY_BTN.replace("w-full", "w-full sm:w-auto sm:self-end sm:min-w-[220px]")}>
          Back to your dashboard
        </Link>
      </>
    );
  } else {
    body = (
      <>
        <p className="text-[14px] text-muted-foreground">
          Pick a plan to start your 30-day trial. You won&apos;t be charged until the trial ends, and posting offers/events and inviting customers unlock right away.
        </p>
        <PlanGrid plans={b.plans} buttonLabel="Start free trial" startingPlanId={b.startingPlanId} onChoose={b.startCheckout} showTrialNote={!b.subscription} />
        {b.checkoutError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{b.checkoutError}</p> : null}
        <p className="text-[12px] text-muted-foreground">Payment is taken securely by Stripe. You&apos;ll come back here when you&apos;re done.</p>
      </>
    );
  }
  return <PageShell title="Start your Stripe trial">{body}</PageShell>;
}

// "Plan & Billing" (web version of app/billing-settings.tsx).
export function BillingSettingsView() {
  const b = useBilling();
  useBusinessOnly(b);
  const [confirming, setConfirming] = useState(false);

  let body;
  if (b.loadError) body = <SectionError message={b.loadError} onRetry={b.retry} />;
  else if (b.isLoading || !b.isBusiness) body = <SectionLoading label="Loading your plan" />;
  else if (b.isLive && b.subscription) {
    body = (
      <>
        <CurrentPlanCard subscription={b.subscription} />
        <p className="text-[14px] text-muted-foreground">Your plan tier is set automatically based on your subscriber count — no need to switch plans manually.</p>
        {confirming ? (
          <div role="alertdialog" aria-labelledby="cancel-title" aria-describedby="cancel-text" className={`${CARD} flex flex-col gap-3`}>
            <h2 id="cancel-title" className="text-[17px] font-bold">Cancel your subscription?</h2>
            <p id="cancel-text" className="text-[14px] text-muted-foreground">
              If you cancel, your business will no longer be listed in the app and you won&apos;t be able to view your subscribers.
            </p>
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" onClick={() => setConfirming(false)} disabled={b.isCancelling} className="min-h-12 cursor-pointer rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">
                Keep subscription
              </button>
              <button
                type="button"
                disabled={b.isCancelling}
                onClick={() => b.cancel()}
                className="flex min-h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-full bg-destructive px-6 text-[15px] font-bold text-white outline-none hover:bg-destructive/90 focus-visible:ring-4 focus-visible:ring-destructive/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {b.isCancelling ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
                Cancel subscription
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="min-h-12 w-full cursor-pointer rounded-full border-2 border-destructive px-6 text-[15px] font-semibold text-destructive outline-none hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30 sm:w-auto sm:self-start">
            Cancel Subscription
          </button>
        )}
        {b.cancelError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{b.cancelError}</p> : null}
      </>
    );
  } else {
    const hadPlan = Boolean(b.subscription);
    body = (
      <>
        {hadPlan ? (
          <div role="status" className="flex items-start gap-3 rounded-xl bg-error-tint p-4 text-[14px] text-destructive">
            <AlertTriangle size={20} className="shrink-0" aria-hidden />
            Your subscription is {b.subscription?.status} — your business isn&apos;t listed in the app and you can&apos;t view your subscribers. Renew to go live again.
          </div>
        ) : (
          <div role="status" className="flex items-start gap-3 rounded-xl bg-brand-dark/10 p-4 text-[14px] text-brand-dark">
            <Info size={20} className="shrink-0" aria-hidden />
            Choose a plan to get your business listed in the app and start building your subscriber base.
          </div>
        )}
        <h2 className="text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">{hadPlan ? "Choose a plan to renew" : "Choose a plan to get started"}</h2>
        <PlanGrid plans={b.plans} buttonLabel={hadPlan ? "Renew with this plan" : "Start free trial"} startingPlanId={b.startingPlanId} onChoose={b.startCheckout} showTrialNote={!hadPlan} />
        {b.checkoutError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{b.checkoutError}</p> : null}
      </>
    );
  }
  return <PageShell title="Plan & Billing">{body}</PageShell>;
}
