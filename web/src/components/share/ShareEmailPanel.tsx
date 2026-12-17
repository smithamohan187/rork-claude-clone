"use client";

import { useState } from "react";
import { ArrowLeft, CheckCircle2, Mail, X } from "lucide-react";
import { CopyCodeButton } from "@/components/coupons/CopyCodeButton";
import { createShareLinks, logShare, type ShareContentType } from "@/lib/api/services/share.service";
import { toPlainMessage } from "@/lib/errors";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same words as the app's "Share by email" screen.
const SUBJECT = "Check this out on TouchPoint!";
const defaultBody = (author: string) =>
  `Hi there,\n\nI thought you'd love this on TouchPoint! It's a platform where you can discover local businesses, earn reward points, and get exclusive deals in your area.\n\nThis one is from ${author} — take a look!`;

interface Draft {
  email: string;
  url: string | null;
  error?: string;
}

// "Share by email" (web version of app/share-email.tsx): add the addresses, and each person gets their OWN
// link, so each can be followed back to you. The backend sends no email: "Open email" opens your email app
// with the message ready for each person.
export function ShareEmailPanel({
  contentType,
  contentId,
  businessId,
  authorName,
  onBack,
}: {
  contentType: ShareContentType;
  contentId: string;
  businessId: string;
  authorName: string;
  onBack: () => void;
}) {
  const [emails, setEmails] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [body, setBody] = useState(() => defaultBody(authorName));
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);

  // Adds what is typed in the box (one or several addresses separated by commas, spaces or semicolons).
  function addFromInput(): string[] {
    const parts = input.split(/[\s,;]+/).filter(Boolean);
    if (parts.length === 0) return emails;
    const bad = parts.find((p) => !EMAIL.test(p));
    if (bad) {
      setInputError(`"${bad}" is not a valid email address`);
      return emails;
    }
    const next = [...new Set([...emails, ...parts.map((p) => p.toLowerCase())])];
    setEmails(next);
    setInput("");
    setInputError(null);
    return next;
  }

  async function createDrafts() {
    const list = addFromInput();
    if (list.length === 0) {
      setInputError("Add at least one email address");
      return;
    }
    setBusy(true);
    const out: Draft[] = [];
    for (const email of list) {
      try {
        const [link] = await createShareLinks({ content_type: contentType, content_id: contentId, business_id: businessId, recipients: [{ contact: email }] });
        out.push({ email, url: link.url });
      } catch (err) {
        out.push({ email, url: null, error: toPlainMessage(err, "Could not create the link") });
      }
    }
    if (out.some((d) => d.url)) logShare(contentType, contentId, "email");
    setDrafts(out);
    setBusy(false);
  }

  const message = (url: string) => `${body.trim()}\n\nCheck it out here:\n${url}`;

  if (drafts) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-muted-foreground">Nothing has been sent yet. Open each email, then press Send in your email app.</p>
        <ul className="flex flex-col gap-2">
          {drafts.map((d) => (
            <li key={d.email} className="flex flex-wrap items-center gap-2 rounded-xl bg-input-fill px-3.5 py-2.5">
              <CheckCircle2 size={16} className={d.url ? "text-primary" : "text-destructive"} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{d.email}</span>
              {d.url ? (
                <>
                  <a
                    href={`mailto:${encodeURIComponent(d.email)}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(message(d.url))}`}
                    aria-label={`Open email to ${d.email}`}
                    className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-brand-dark px-4 text-[13px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                  >
                    <Mail size={14} aria-hidden /> Open email
                  </a>
                  <CopyCodeButton code={message(d.url)} label="Copy message" className="!bg-white !text-brand-dark hover:!bg-hairline" />
                </>
              ) : (
                <span role="alert" className="text-[13px] text-destructive">{d.error}</span>
              )}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onBack} className="min-h-11 cursor-pointer self-start rounded-full px-4 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={onBack} className="flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-full pr-4 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
        <ArrowLeft size={16} aria-hidden /> Back
      </button>
      <div>
        <label htmlFor="share-email-input" className="mb-1 block text-[12px] font-semibold text-muted-foreground">Send to</label>
        <div className="flex gap-2">
          <input
            id="share-email-input"
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="friend@example.com"
            value={input}
            aria-invalid={inputError ? true : undefined}
            onChange={(e) => {
              setInput(e.target.value);
              setInputError(null);
            }}
            // Enter or comma adds the address to the list.
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addFromInput();
              }
            }}
            className="h-11 min-w-0 flex-1 rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40"
          />
          <button type="button" onClick={addFromInput} className="min-h-11 cursor-pointer rounded-full bg-light-green px-5 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-primary/20 focus-visible:ring-4 focus-visible:ring-primary/40">
            Add
          </button>
        </div>
        {inputError ? <p role="alert" className="mt-1 text-[13px] text-destructive">{inputError}</p> : null}
        {emails.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {emails.map((e) => (
              <li key={e} className="flex items-center gap-1 rounded-full bg-light-green py-1 pr-1 pl-3 text-[13px] font-semibold text-brand-dark">
                {e}
                <button type="button" aria-label={`Remove ${e}`} onClick={() => setEmails((l) => l.filter((x) => x !== e))} className="flex size-8 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-primary">
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div>
        <label htmlFor="share-email-body" className="mb-1 block text-[12px] font-semibold text-muted-foreground">Message (each person&apos;s own link is added)</label>
        <textarea
          id="share-email-body"
          rows={6}
          maxLength={1500}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full resize-y rounded-xl bg-input-fill px-3.5 py-2.5 text-[14px] leading-5 outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
        />
      </div>
      <button
        type="button"
        onClick={createDrafts}
        disabled={busy}
        className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Mail size={16} aria-hidden />
        {busy ? "Creating links…" : "Create email drafts"}
      </button>
    </div>
  );
}
