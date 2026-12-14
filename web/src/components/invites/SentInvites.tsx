"use client";

import { Inbox } from "lucide-react";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import type { CustomerInvite, CustomerInviteStatus } from "@/lib/api/services/invites.service";

const STATUS: Record<CustomerInviteStatus, { label: string; className: string }> = {
  sent: { label: "Invited", className: "bg-input-fill text-muted-foreground" },
  registered: { label: "Signed up", className: "bg-[#FEF3C7] text-[#92400E]" },
  subscribed: { label: "Subscribed", className: "bg-light-green text-brand-dark" },
};

// "05 Mar 2026"
function day(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

// "Sent Invites" (the history list of the app's Invite Customers screen): everyone invited so far and
// whether they have signed up and subscribed.
export function SentInvites({
  invites,
  isLoading,
  errorMessage,
  onRetry,
}: {
  invites: CustomerInvite[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}) {
  const subscribed = invites.filter((i) => i.status === "subscribed").length;
  return (
    <section aria-labelledby="sent-invites-heading" className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6">
      <h2 id="sent-invites-heading" className="text-[18px] font-bold">Sent invites</h2>
      {invites.length > 0 ? (
        <p className="mb-3 text-[13px] text-muted-foreground">
          {invites.length} invited · {subscribed} subscribed
        </p>
      ) : null}
      {errorMessage ? (
        <SectionError message={errorMessage} onRetry={onRetry} />
      ) : isLoading ? (
        <SectionLoading label="Loading sent invites" />
      ) : invites.length === 0 ? (
        <div className="mt-3 flex flex-col items-center gap-2 rounded-xl bg-input-fill px-4 py-10 text-center">
          <Inbox size={32} strokeWidth={1.5} className="text-brand-dark" aria-hidden />
          <p className="text-[14px] text-muted-foreground">No invites yet. People you invite will show up here.</p>
        </div>
      ) : (
        <ul className="mt-2 divide-y divide-hairline">
          {invites.map((invite) => {
            const status = STATUS[invite.status];
            return (
              <li key={invite.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold">{invite.invitee_name || invite.invitee_identifier}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">
                    {invite.invitee_name ? `${invite.invitee_email || invite.invitee_identifier} · ` : ""}
                    {day(invite.created_at)}
                  </span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${status.className}`}>{status.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
