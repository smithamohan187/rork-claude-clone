// An invite or share link followed by someone who is not signed in yet. The link carries a code
// (?invite=CODE on the sign-up / sign-in page); it is remembered here until they have an account,
// then used once (web version of utils/shareReferral.ts in the app). The code is not a secret.
import { resolvePendingInvite, resolveShareReferral } from "@/lib/api/services/invites.service";

const KEY = "tp:pending-invite";

export interface PendingInvite {
  code: string;
  content_type: string;
  content_id: string;
  business_id: string;
}

// Link types the website can use after sign-up. (Business-to-business invites, QR scans and
// subscriber referrals are not handled on the web yet.)
const SUPPORTED = new Set(["business", "app_referral", "post", "offer", "event", "broadcast"]);

export function getPendingInvite(): PendingInvite | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingInvite) : null;
  } catch {
    return null;
  }
}

function setPendingInvite(invite: PendingInvite): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(invite));
  } catch {
    // Storage blocked: the invite is lost, but signing up still works.
  }
}

export function clearPendingInvite(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

// The name of the box on the sign-up form / body field the backend expects for this link type.
export function signUpFieldsFor(invite: PendingInvite | null, typedReferralCode: string) {
  return {
    referral_code: invite?.content_type === "app_referral" ? invite.code : typedReferralCode || undefined,
    customer_invite_code: invite?.content_type === "business" ? invite.code : undefined,
    share_referral_code:
      invite && ["post", "offer", "event", "broadcast"].includes(invite.content_type) ? invite.code : undefined,
  };
}

// The page this link leads to on the website.
function landingFor(invite: PendingInvite): string {
  switch (invite.content_type) {
    case "business":
      return `/business-profile/${invite.business_id}`;
    case "post":
      return `/posts/${invite.content_id}`;
    case "offer":
      return `/offers/${invite.content_id}`;
    case "event":
      return `/events/${invite.content_id}`;
    default:
      return "/feed";
  }
}

// Reads ?invite=CODE from the address and remembers what it points at. Safe to call many times.
let capturing: Promise<PendingInvite | null> | null = null;
export function captureInviteFromUrl(): Promise<PendingInvite | null> {
  const code = new URLSearchParams(window.location.search).get("invite")?.trim().slice(0, 30);
  if (!code) return Promise.resolve(getPendingInvite());
  if (getPendingInvite()?.code === code) return Promise.resolve(getPendingInvite());
  capturing ??= resolveShareReferral(code)
    .then((resolved) => {
      if (!resolved || !SUPPORTED.has(resolved.content_type)) return getPendingInvite();
      const invite = { code, content_type: resolved.content_type, content_id: resolved.content_id, business_id: resolved.business_id };
      setPendingInvite(invite);
      return invite;
    })
    .catch(() => getPendingInvite())
    .finally(() => {
      capturing = null;
    });
  return capturing;
}

// After sign-up or sign-in: uses the remembered link once. A customer invite subscribes them to the
// business (with any welcome points). Returns the page to open, or null when there was no link.
export async function applyPendingInvite(): Promise<string | null> {
  const invite = getPendingInvite();
  if (!invite) return null;
  let landing = landingFor(invite);
  if (invite.content_type === "business") {
    try {
      const joined = await resolvePendingInvite(invite.code);
      if (joined.matched && joined.business) landing = `/business-profile/${joined.business.id}?welcomePoints=${joined.welcomePoints}`;
    } catch {
      // Joining failed (for example the code was already used): they still land on the business page.
    }
  }
  clearPendingInvite();
  return landing;
}
