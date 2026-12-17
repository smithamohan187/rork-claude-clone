"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Circle, Lock } from "lucide-react";
import { isOwnerPageReady } from "@/lib/ownerPages";
import type { DashboardSummary } from "@/lib/api/services/businessDashboard.service";

interface Item {
  id: string;
  label: string;
  done: boolean;
  href: string;
  optional?: boolean;
  // Needs the profile finished and the trial started first (the server enforces this too).
  gated?: boolean;
}

const LOCK_MESSAGE = "Complete your business profile and start your Stripe trial to unlock this.";

// "Finish setting up your business" (web version of components/business/SetupChecklist.tsx). It disappears once
// every required step is done. A step whose page is not on the website yet is shown as "Coming soon".
export function SetupChecklist({ summary, unlocked }: { summary: DashboardSummary; unlocked: boolean }) {
  const [lockedNote, setLockedNote] = useState(false);

  const trialStarted = summary.subscription_status === "trial" || summary.subscription_status === "active";
  const items: Item[] = [
    { id: "profile", label: "Complete your profile", done: summary.profile_complete, href: "/business-complete-profile" },
    { id: "rewards", label: "Add rewards & prizes", done: summary.has_rewards, href: "/business/rewards/configuration?returnTo=dashboard", optional: true },
    { id: "trial", label: "Start your Stripe trial", done: trialStarted, href: "/billing/start-trial" },
    { id: "post", label: "Add a post", done: summary.post_count > 0, href: "/posts/new", gated: true },
    { id: "invite", label: "Invite a customer", done: summary.invite_count > 0, href: "/invite-customers", gated: true },
  ];
  const required = items.filter((i) => !i.optional);
  const doneCount = required.filter((i) => i.done).length;
  if (doneCount === required.length) return null;

  return (
    <section aria-labelledby="setup-heading" className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="setup-heading" className="text-[18px] font-bold">Finish setting up your business</h2>
        <span className="text-[13px] font-semibold text-muted-foreground">{doneCount} of {required.length}</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={required.length}
        aria-valuenow={doneCount}
        aria-label="Set-up progress"
        className="mb-4 h-2 overflow-hidden rounded-full bg-input-fill"
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(doneCount / required.length) * 100}%` }} />
      </div>
      <ul className="flex flex-col">
        {items.map((item) => {
          const locked = item.gated && !unlocked && !item.done;
          const ready = isOwnerPageReady(item.href);
          const inner = (
            <>
              <span
                aria-hidden
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-primary text-white" : "bg-input-fill text-placeholder"}`}
              >
                {item.done ? <Check size={14} /> : locked ? <Lock size={11} /> : <Circle size={10} />}
              </span>
              <span className={`min-w-0 flex-1 text-left text-[15px] ${item.done ? "text-muted-foreground" : locked ? "text-placeholder" : "font-semibold text-foreground"}`}>
                {item.label}
                {item.optional ? <span className="font-normal text-muted-foreground"> (Optional)</span> : null}
              </span>
            </>
          );
          const rowClass = "flex min-h-11 w-full items-center gap-3 rounded-xl px-2 outline-none focus-visible:ring-4 focus-visible:ring-primary/40";
          return (
            <li key={item.id}>
              {item.done ? (
                <div className={rowClass}>{inner}</div>
              ) : locked ? (
                <button type="button" onClick={() => setLockedNote(true)} aria-label={`${item.label} (locked)`} className={`${rowClass} cursor-pointer hover:bg-input-fill`}>
                  {inner}
                </button>
              ) : ready ? (
                <Link href={item.href} className={`${rowClass} cursor-pointer hover:bg-light-green`}>
                  {inner}
                  <ChevronRight size={16} className="shrink-0 text-placeholder" aria-hidden />
                </Link>
              ) : (
                <div className={`${rowClass} opacity-70`}>
                  {inner}
                  <span className="shrink-0 rounded-full bg-input-fill px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">Coming soon</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {lockedNote ? <p role="status" className="mt-3 rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">{LOCK_MESSAGE}</p> : null}
      {!(items[0].done && items[2].done) ? (
        <p className="mt-3 text-[13px] text-muted-foreground">
          Complete your profile and start your Stripe trial to unlock posting offers/events and inviting customers.
        </p>
      ) : null}
    </section>
  );
}
