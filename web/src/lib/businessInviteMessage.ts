// The words of the "invite a business" email (same as app/business-invite-email.tsx). Used by the banner's
// one-address box and by the Invite via Email page.
export const INVITE_SUBJECT = "Join me on TouchPoint — Grow your business with loyal customers";
export const INVITE_BODY =
  "Hi there,\n\nI'd like to invite you to join TouchPoint — a platform that helps businesses connect with customers " +
  "through offers, events, and a rewards system.\n\nLooking forward to seeing your business on the platform!";

// The whole email text with the person's own link added under the message.
export function inviteMessage(body: string, url: string): string {
  return `${body.trim()}\n\nCreate your free business profile here:\n${url}`;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// An email link longer than this is often refused by email programs and browsers.
export const MAX_MAILTO_LENGTH = 1900;

// The email link for an invitation. One person is addressed directly; several go in Bcc so nobody sees the
// others' addresses.
export function buildInviteMailto(recipients: string[], subject: string, message: string): string {
  const to = recipients.length === 1 ? recipients[0] : "";
  const bcc = recipients.length > 1 ? `&bcc=${recipients.join(",")}` : "";
  return `mailto:${to}?subject=${encodeURIComponent(subject)}${bcc}&body=${encodeURIComponent(message)}`;
}
