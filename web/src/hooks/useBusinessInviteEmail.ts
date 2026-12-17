"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessInviteCode } from "@/lib/api/services/businessInvite.service";
import { copyText } from "@/lib/clipboard";
import { EMAIL_RE, INVITE_BODY, INVITE_SUBJECT, MAX_MAILTO_LENGTH, buildInviteMailto, inviteMessage } from "@/lib/businessInviteMessage";
import { toPlainMessage } from "@/lib/errors";

export type SendOutcome = { kind: "opened"; count: number } | { kind: "copied"; count: number } | { kind: "failed" } | null;

// Everything behind "Invite via Email" (web version of app/business-invite-email.tsx). The website cannot send
// email itself (the backend sends none), so Send opens the visitor's own email program with everything filled in.
export function useBusinessInviteEmail() {
  const { user, authLoading } = useAuth();
  const invite = useQuery({
    queryKey: ["business-invite-code", user?.profile_id ?? "member"],
    queryFn: fetchBusinessInviteCode,
    enabled: Boolean(user),
    retry: false,
  });

  const [emails, setEmails] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [subject, setSubject] = useState(INVITE_SUBJECT);
  const [body, setBody] = useState(INVITE_BODY);
  const [outcome, setOutcome] = useState<SendOutcome>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  // Turns what is typed into a chip. Returns the new list, or null when it is not a valid address.
  function commit(raw: string, current: string[]): string[] | null {
    const v = raw.trim().replace(/[,;]+$/, "").trim();
    if (!v) return current;
    if (!EMAIL_RE.test(v)) {
      setInputError("Enter a valid email address");
      return null;
    }
    setInputError(null);
    return current.includes(v.toLowerCase()) ? current : [...current, v.toLowerCase()];
  }

  function addFromInput() {
    const next = commit(input, emails);
    if (next) {
      setEmails(next);
      setInput("");
    }
  }

  // Typing a space, comma or semicolon (or pasting a list) finishes an address.
  function onInputChange(text: string) {
    setOutcome(null);
    if (/[\s,;]$/.test(text) || /[\s,;]./.test(text)) {
      let next = emails;
      const parts = text.split(/[\s,;]+/).filter(Boolean);
      const last = /[\s,;]$/.test(text) ? null : parts.pop();
      let bad = "";
      for (const p of parts) {
        const r = commit(p, next);
        if (r) next = r;
        else bad = p;
      }
      setEmails(next);
      setInput(bad || last || "");
      return;
    }
    setInputError(null);
    setInput(text);
  }

  const pendingValid = input.trim() && EMAIL_RE.test(input.trim()) && !emails.includes(input.trim().toLowerCase());
  const recipients = pendingValid ? [...emails, input.trim().toLowerCase()] : emails;
  const message = invite.data ? inviteMessage(body, invite.data.url) : "";

  async function send() {
    setOutcome(null);
    setSendError(null);
    if (recipients.length === 0) {
      setSendError("Add at least one email address.");
      return;
    }
    if (!invite.data) return;
    const url = buildInviteMailto(recipients, subject, message);
    if (url.length <= MAX_MAILTO_LENGTH) {
      window.location.assign(url);
      setEmails(recipients);
      setInput("");
      setOutcome({ kind: "opened", count: recipients.length });
      return;
    }
    // Too long for an email link: copy the whole email instead so it can be pasted.
    const ok = await copyText(`To: ${recipients.join(", ")}\nSubject: ${subject}\n\n${message}`);
    setOutcome(ok ? { kind: "copied", count: recipients.length } : { kind: "failed" });
  }

  return {
    authLoading,
    isLoading: authLoading || !user || invite.isPending,
    loadError: invite.isError ? toPlainMessage(invite.error, "Could not load your invite link.") : null,
    retry: () => invite.refetch(),
    link: invite.data?.url ?? "",
    emails,
    removeEmail: (e: string) => setEmails((l) => l.filter((x) => x !== e)),
    input,
    onInputChange,
    addFromInput,
    inputError,
    subject,
    setSubject: (v: string) => { setSubject(v); setOutcome(null); },
    body,
    setBody: (v: string) => { setBody(v); setOutcome(null); },
    message,
    recipients,
    canSend: recipients.length > 0 && Boolean(invite.data),
    send,
    outcome,
    sendError,
  };
}
