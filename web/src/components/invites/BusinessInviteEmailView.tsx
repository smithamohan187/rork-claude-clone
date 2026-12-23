"use client";

import Link from "next/link";
import { ArrowLeft, Eye, Mail, X } from "lucide-react";
import { useBusinessInviteEmail } from "@/hooks/useBusinessInviteEmail";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import { MessageChannels } from "@/components/invites/MessageChannels";

const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const LABEL = "mb-1 block text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase";
const FIELD = "w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-within:ring-4 focus-within:ring-primary/40 focus-visible:ring-4 focus-visible:ring-primary/40";

// "Invite via Email" (web version of app/business-invite-email.tsx): invite one or several businesses by email.
// The SMS and WhatsApp versions of this screen are not on the website (no phone contacts or texting).
export function BusinessInviteEmailView() {
  const f = useBusinessInviteEmail();

  let body;
  if (f.loadError) body = <SectionError message={f.loadError} onRetry={f.retry} />;
  else if (f.isLoading) body = <SectionLoading label="Loading your invite link" />;
  else {
    body = (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <form noValidate onSubmit={(e) => { e.preventDefault(); void f.send(); }} className={`${CARD} flex flex-col gap-5`}>
          <div>
            <label htmlFor="bi-to" className={LABEL}>To</label>
            <div className={`${FIELD} flex min-h-11 flex-wrap items-center gap-2 py-2`}>
              {f.emails.map((e) => (
                <span key={e} className="flex items-center gap-1 rounded-full bg-light-green py-1 pr-1 pl-3 text-[13px] font-semibold text-brand-dark">
                  {e}
                  <button type="button" onClick={() => f.removeEmail(e)} aria-label={`Remove ${e}`} className="flex size-6 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-primary"><X size={12} aria-hidden /></button>
                </span>
              ))}
              <input
                id="bi-to"
                type="text"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                value={f.input}
                onChange={(e) => f.onInputChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && f.input.trim()) { e.preventDefault(); f.addFromInput(); } }}
                onBlur={f.addFromInput}
                placeholder={f.emails.length === 0 ? "Enter email addresses…" : "Add another…"}
                autoComplete="off"
                aria-invalid={f.inputError ? true : undefined}
                className="h-8 min-w-[160px] flex-1 bg-transparent text-[15px] outline-none placeholder:text-placeholder"
              />
            </div>
            {f.inputError ? <p role="alert" className="mt-1 text-[13px] text-destructive">{f.inputError}</p> : <p className="mt-1 text-[12px] text-muted-foreground">Separate addresses with a space, comma or Enter. Several addresses go in Bcc so nobody sees the others.</p>}
          </div>
          <div>
            <label htmlFor="bi-subject" className={LABEL}>Subject</label>
            <input id="bi-subject" value={f.subject} onChange={(e) => f.setSubject(e.target.value)} className={`${FIELD} h-11`} />
          </div>
          <div>
            <label htmlFor="bi-body" className={LABEL}>Message</label>
            <textarea id="bi-body" rows={8} value={f.body} onChange={(e) => f.setBody(e.target.value)} className={`${FIELD} resize-y py-2.5`} />
            <p className="mt-1 text-[12px] text-muted-foreground">Your personal invite link is added under your message.</p>
          </div>
          {f.sendError ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{f.sendError}</p> : null}
          {f.outcome?.kind === "opened" ? (
            <p role="status" className="rounded-xl bg-light-green px-4 py-3 text-[14px] text-brand-dark">Your email program should have opened with the invitation for {f.outcome.count} {f.outcome.count === 1 ? "person" : "people"}. Press Send there. If nothing opened, copy the message from the preview instead.</p>
          ) : null}
          {f.outcome?.kind === "copied" ? (
            <p role="status" className="rounded-xl bg-light-green px-4 py-3 text-[14px] text-brand-dark">That is too many addresses for an email link, so the whole email was copied. Paste it into a new message, or send fewer invitations at a time.</p>
          ) : null}
          {f.outcome?.kind === "failed" ? (
            <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">That is too many addresses for an email link and the browser would not copy it. Send fewer invitations at a time.</p>
          ) : null}
          <button type="submit" disabled={!f.canSend} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50">
            <Mail size={16} aria-hidden />
            Send Email{f.recipients.length > 0 ? ` (${f.recipients.length})` : ""}
          </button>
          <div className="border-t border-hairline pt-4">
            <p className="mb-2 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase">Or send it another way</p>
            <MessageChannels message={f.message} />
          </div>
        </form>

        <section className={CARD} aria-labelledby="bi-preview">
          <h2 id="bi-preview" className="mb-3 flex items-center gap-2 text-[13px] font-bold tracking-[1px] text-muted-foreground uppercase"><Eye size={15} aria-hidden /> Preview</h2>
          <div className="rounded-xl bg-input-fill p-4">
            <p className="text-[12px] text-muted-foreground">To: {f.recipients.length > 0 ? f.recipients.join(", ") : "—"}</p>
            <p className="mt-1 text-[15px] font-bold break-words">{f.subject}</p>
            <p className="mt-3 text-[14px] break-words whitespace-pre-wrap">{f.message}</p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/businesses" aria-label="Back to businesses" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Invite via Email</h1>
          <p className="text-[13px] text-muted-foreground">Invite a business to join TouchPoint</p>
        </div>
      </div>
      {body}
    </main>
  );
}
