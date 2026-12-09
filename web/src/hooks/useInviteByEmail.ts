"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your friend's email address")
    .max(254, "That email address is too long")
    .pipe(z.email("Enter a valid email address")),
});
type Values = z.infer<typeof schema>;

// The words of the invitation (the same sentence the app puts in its invite message).
export const INVITE_SUBJECT = "Join me on TouchPoints";
export function inviteMessage(url: string): string {
  return `Come join TouchPoints! Check out offers and events from businesses of your interest: ${url}`;
}

// "Invite by email" for the website. The backend has no endpoint that sends a friend an invitation, so this
// opens the visitor's own email app with the message ready (a mailto: link). Nothing is sent from here.
export function useInviteByEmail(url: string | null) {
  const [opened, setOpened] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  // Opens the email app with the address, subject and message filled in.
  const onSubmit = form.handleSubmit((values) => {
    if (!url) return;
    const href = `mailto:${encodeURIComponent(values.email)}?subject=${encodeURIComponent(INVITE_SUBJECT)}&body=${encodeURIComponent(inviteMessage(url))}`;
    setOpened(values.email);
    window.location.assign(href);
  });

  return { form, onSubmit, opened, clearOpened: () => setOpened(null) };
}
