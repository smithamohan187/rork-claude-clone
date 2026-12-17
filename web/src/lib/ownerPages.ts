// Business-owner pages that exist on the website. The dashboard shows a link as "Coming soon" until its page
// is here: add the address to this list when you port the page (so no link ever leads to a missing page).
const READY = new Set<string>([
  "/invite-customers",
  "/messages",
  "/business-qr/me",
  "/notifications",
  "/business-complete-profile",
  "/edit-business",
  "/billing",
  "/billing/start-trial",
  "/posts/new",
  "/business/content",
  "/business/content/offers",
  "/offers/new",
  "/business/content/events",
  "/events/new",
  "/business/rewards/configuration",
  "/scan-coupon",
  "/business/members",
  "/business/analytics",
]);

// True when this address is a real page on the website.
export function isOwnerPageReady(href: string): boolean {
  return READY.has(href.split("?")[0]);
}
