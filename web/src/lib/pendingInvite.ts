// An invite or share link followed by someone who is not signed in yet. The link carries a code
// (?invite=CODE on the sign-up / sign-in page); it is remembered here until they have an account,
// then used once (web version of utils/shareReferral.ts in the app). The code is not a secret.
import { resolvePendingInvite, resolveShareReferral, scanSubscribeToBusiness } from "@/lib/api/services/invites.service";

const KEY = "tp:pending-invite";

export interface PendingInvite {
  code: string;
  content_type: string;
  content_id: string;
  business_id: string;
}

// Link types the website can use after sign-up. (QR scans and subscriber referrals are not handled
// on the web yet.) "business_invite" is someone inviting a business owner to register: it is used
// by the business sign-up page, not by the personal sign-up.
const SUPPORTED = new Set(["business", "business_invite", "app_referral", "post", "offer", "event", "broadcast"]);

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

// The code to send when registering a business, if the visitor came from an "invite a business" link.
export function businessInviteCode(invite: PendingInvite | null): string | undefined {
  return invite?.content_type === "business_invite" ? invite.code : undefined;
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
    case "business_qr":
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
  // A business's "scan to subscribe" QR link carries the business id itself (?scan=<id>), no code to look up.
  const scan = new URLSearchParams(window.location.search).get("scan")?.trim();
  if (scan && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(scan)) {
    const invite = { code: scan, content_type: "business_qr", content_id: scan, business_id: scan };
    setPendingInvite(invite);
    return Promise.resolve(invite);
  }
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
  // An "invite a business" link leads to "Create business profile"; the code is used there.
  if (invite.content_type === "business_invite") return "/create-business-profile";
  let landing = landingFor(invite);
  if (invite.content_type === "business_qr") {
    try {
      const joined = await scanSubscribeToBusiness(invite.business_id);
      landing = `/business-profile/${joined.business.id}?welcomePoints=${joined.welcomePoints}`;
    } catch {
      // Subscribing failed (for example the business is not live yet): they still land on its page.
    }
  }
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
