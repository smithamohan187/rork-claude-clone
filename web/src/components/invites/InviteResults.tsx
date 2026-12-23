"use client";

import { AlertCircle, CheckCircle2, Mail, MinusCircle } from "lucide-react";
import { CopyCodeButton } from "@/components/coupons/CopyCodeButton";
import { inviteMessage, inviteSubject, type InviteResult } from "@/hooks/useInviteCustomers";
import { MessageChannels } from "@/components/invites/MessageChannels";

// After "Create invites": one line per person. The backend does not send anything, so each person's
// own link is sent from here: "Open email" opens the owner's email app with the message ready, and
// "WhatsApp" and "Text message" (phones only) open those apps with the message ready, and "Copy message" works anywhere.
export function InviteResults({ results, businessName, onClose }: { results: InviteResult[]; businessName: string; onClose: () => void }) {
  const created = results.filter((r) => r.status === "created");
  return (
    <section aria-label="Invites created" className="rounded-[20px] bg-light-green p-5 ring-1 ring-primary/30">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-bold text-brand-dark">
            {created.length === 0 ? "No new invites were created" : `${created.length} invite${created.length === 1 ? "" : "s"} created`}
          </h2>
          {created.length > 0 ? (
            <p className="text-[13px] text-brand-dark/80">
              Nothing has been sent yet. Send each person their own link below. They are saved even if you close this.
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 cursor-pointer rounded-full px-4 text-[14px] font-semibold text-brand-dark outline-none hover:bg-white/60 focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          Done
        </button>
      </div>
      <ul className="flex flex-col gap-2">
        {results.map((r) => {
          const text = r.url ? inviteMessage(businessName, r.url) : "";
          return (
            <li key={r.key} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3">
              {r.status === "created" ? (
                <CheckCircle2 size={18} className="shrink-0 text-primary" aria-hidden />
              ) : r.status === "duplicate" ? (
                <MinusCircle size={18} className="shrink-0 text-muted-foreground" aria-hidden />
              ) : (
                <AlertCircle size={18} className="shrink-0 text-destructive" aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{r.name}</span>
                {r.status !== "created" ? (
                  <span className={`block text-[13px] ${r.status === "error" ? "text-destructive" : "text-muted-foreground"}`}>{r.reason}</span>
                ) : r.email ? null : (
                  <span className="block text-[13px] text-muted-foreground">Phone only: send the message by WhatsApp or text, or copy it.</span>
                )}
              </span>
              {r.status === "created" && r.url ? (
                <span className="flex flex-wrap gap-2">
                  {r.email ? (
                    <a
                      href={`mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent(inviteSubject(businessName))}&body=${encodeURIComponent(text)}`}
                      aria-label={`Open email to ${r.name}`}
                      className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-brand-dark px-4 text-[13px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                    >
                      <Mail size={14} aria-hidden />
                      Open email
                    </a>
                  ) : null}
                  <MessageChannels message={text} phone={r.phone} who={r.name} compact />
                  <CopyCodeButton code={text} label="Copy message" className={r.email ? "!bg-input-fill !text-brand-dark hover:!bg-hairline" : ""} />
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
