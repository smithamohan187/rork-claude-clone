# Web Porting Queue

Work list for the `web-porter` agent (`.claude/agents/web-porter.md`). One screen per run, in the
order below. The agent never commits — you review each screen, commit it yourself, then mark it
`approved`.

**Status key:** `todo` → `ported` (agent finished, waiting for your review) → `approved` (you
reviewed it and committed). Also: `blocked` (needs something from you — see Needs human) and
`skip` (intentionally not ported to web).

**Theme reminder:** same colours, Inter font and radii as the mobile app. Home page uses the
Unsplash background with the green overlay; sign-in / sign-up use `auth-bg.png` with a white card.

**Forms on larger screens:** lay them out like normal web forms, not a tall narrow phone column: a
wide card with fields in two columns and a compact submit button (see `/sign-up`:
`<AuthShell layout="wide">`). Short forms get a two-panel card (see `/sign-in`:
`<AuthShell layout="split">`). Every form must be responsive: single column on phones, no sideways
scrolling from 320px up to large desktop screens.

**Route note:** web routes mirror the mobile routes (route groups like `(auth)` and `(tabs)` are
dropped). `b/[id]` and `s/[code]` currently exist on the backend domain — see Needs human #1.

---

## Phase 0 — Foundation & public entry (start here)

- [x] approved — Foundation: API client, auth context, sign-in logic, dashboard placeholder (built in setup)
- [x] approved — `app/index.tsx` → `/` &nbsp; Home / role select · **Unsplash background + green overlay** (replaces the temporary landing page)
- [x] approved — `app/(auth)/sign-in.tsx` → `/sign-in` &nbsp; **restyle** with `auth-bg.png` + white card (logic already works)
- [ ] ported — `app/(auth)/sign-up.tsx` → `/sign-up` &nbsp; Customer sign-up · `auth-bg.png`
- [ ] ported — `app/(auth)/business-sign-up.tsx` → `/business-sign-up` &nbsp; Business sign-up · `auth-bg.png`
- [ ] ported — `app/forgot-password.tsx` → `/forgot-password`
- [ ] skip — `app/otp-request.tsx` → `/otp-request` &nbsp; no OTP sign-in on web (see Needs human #7)
- [ ] skip — `app/otp-verify.tsx` → `/otp-verify` &nbsp; no OTP sign-in on web (see Needs human #7)
- [ ] ported — `app/password-reset-sent.tsx` → `/password-reset-sent`
- [ ] ported — `app/+not-found.tsx` → `/not-found` (Next `not-found.tsx`)

## Phase 1 — Browsing pages (in the app these are only reachable after signing in)

> **Correction (2026-12-02):** this phase used to be called "Public pages (SEO, no sign-in needed)".
> That was wrong: in the mobile app a customer or business must be logged in to see these screens, so
> the website should treat them as signed-in pages too. Only the legal/help pages
> (`privacy-policy`, `terms-conditions`, `help-support`) and the QR landing `b/[id]` are meant to be
> reachable without signing in — confirm those with the owner before porting. `/businesses` has been moved behind sign-in — see Needs human #18.

- [ ] ported — `app/(tabs)/marketplace/businessDirectory.tsx` → `/businesses` &nbsp; Business directory
- [ ] ported — `app/(tabs)/marketplace/index.tsx` → `/businesses` &nbsp; same list as the directory; its "Invite a Business" banner is on that page
- [ ] ported — `app/business-profile/[id].tsx` → `/business-profile/[id]` &nbsp; Business profile (read-only + subscribe; see Needs human #19)
- [ ] skip — `app/business/[id].tsx` &nbsp; old screen on sample data; the real business page is `/business-profile/[id]`
- [ ] skip — `app/b/[id].tsx` → `/b/[id]` &nbsp; QR "scan to subscribe" landing is served by the backend at `touchpoint-app.com/b/:id` (decided, Needs human #1)
- [ ] ported — `app/view-offer.tsx` → `/offers/[id]` &nbsp; Offer page (signed-in only; see Needs human #20)
- [ ] ported — `app/view-event.tsx` → `/events/[id]` &nbsp; Event page (signed-in only; see Needs human #21)
- [ ] ported — `app/view-post.tsx` → `/posts/[id]` &nbsp; Post page (signed-in only; see Needs human #22)
- [ ] skip — `app/offers.tsx` &nbsp; old offers list on sample data; real offers show in the feed and at `/offers/[id]`
- [ ] skip — `app/promotion/[id].tsx` &nbsp; old page on sample data; real promotions are offers at `/offers/[id]`
- [ ] skip — `app/product/[id].tsx` &nbsp; shop page on sample data; the backend has no products
- [ ] blocked — `app/full-map.tsx` → `/map` &nbsp; Map of businesses (see Needs human #30)
- [ ] ported — `app/privacy-policy.tsx` → `/privacy-policy` &nbsp; Public page (no sign-in)
- [ ] ported — `app/terms-conditions.tsx` → `/terms-conditions` &nbsp; Public page (no sign-in)
- [ ] ported — `app/help-support.tsx` → `/help-support` &nbsp; Public page; App Version and Rate the App left out (see Needs human)

## Phase 2 — Customer app (signed in)

Navigation shell first (sidebar/top bar replacing the mobile bottom tabs):

- [ ] ported — `app/(tabs)/_layout.tsx` → `(app)/layout.tsx` &nbsp; App shell + navigation (see Needs human #24)
- [ ] ported — `app/(tabs)/feed/index.tsx` → `/feed` &nbsp; Home feed (see Needs human #25)
- [ ] skip — `app/(tabs)/feed/community.tsx` &nbsp; community feed on sample data
- [ ] todo — `app/(tabs)/feed/personalised.tsx` → `/feed/personalised`
- [ ] ported — `app/(tabs)/feed/notifications.tsx` → `/notifications` &nbsp; Notifications (see Needs human #27)
- [ ] ported — `app/(tabs)/rewards/index.tsx` → `/rewards` &nbsp; Points, tiers, rewards, **redeem pop-up** (see Needs human #26, #28)
- [ ] ported — `app/(tabs)/rewards/coupons.tsx` → `/rewards/coupons` &nbsp; My Coupons (see Needs human #28, #29)
- [ ] ported — `app/coupon/[id].tsx` → `/coupon/[id]` &nbsp; Coupon with QR + countdown (see Needs human #28, #29)
- [ ] todo — `app/scan-coupon.tsx` → `/scan-coupon` &nbsp; no camera on web: **the owner types the coupon code**
- [ ] ported — `app/subscribed-businesses.tsx` → `/subscribed-businesses` &nbsp; My Subscriptions (see Needs human #34)
- [ ] skip — `app/manage-subscription.tsx` &nbsp; old plan screen saved only on the phone; real billing is `/billing`
- [ ] ported — `app/saved-activity.tsx` → `/saved` &nbsp; Bookmarks (see Needs human #33)
- [ ] ported — `app/(tabs)/profile/index.tsx` → `/profile`
- [ ] ported — `app/user-profile.tsx` → `/user-profile` &nbsp; includes tier badge (same screen as `/profile`, see Needs human #32)
- [ ] ported — `app/my-profile.tsx` → `/my-profile`
- [ ] ported — `app/public-profile.tsx` → `/public-profile`
- [ ] ported — `app/my-referrals.tsx` → `/my-referrals` &nbsp; My Referrals (see Needs human #36)
- [ ] blocked — `app/invite.tsx` → `/invite` &nbsp; the screen is 100% mock data (see Needs human #36)
- [ ] ported — `app/invite-friends/contacts.tsx` → `/invite-friends/contacts` &nbsp; link + code to copy, and an email box that opens the visitor's email app (see Needs human #36)
- [ ] skip — `app/referral-request.tsx` &nbsp; prototype on sample data; sends nothing (would need a backend feature first)
- [ ] skip — `app/referral-tracking.tsx` &nbsp; prototype with sample codes; real list is `/my-referrals`
- [ ] skip — `app/personalised-request.tsx` &nbsp; says "Request Submitted!" but sends nothing; fix in the app first
- [ ] skip — `app/new-member-onboarding.tsx` &nbsp; a simulation
- [ ] skip — `app/feed-preview/user-feed.tsx` &nbsp; only shows the community feed (sample data)
- [ ] skip — `app/feed-preview/new-user-feed.tsx` &nbsp; only repeats the home feed, already at `/feed`
- [ ] todo — `app/share-email.tsx` → `/share-email`
- [ ] skip — `app/share-sms.tsx` &nbsp; replaced by email share (`share-email`)

Account & settings:

- [ ] ported — `app/change-password.tsx` → `/settings/change-password` &nbsp; see Needs human #35
- [ ] ported — `app/privacy-security.tsx` → `/settings/privacy-security` &nbsp; see Needs human #35
- [ ] ported — `app/active-sessions.tsx` → `/settings/active-sessions` &nbsp; see Needs human #35
- [ ] skip — `app/download-data.tsx` → `/settings/download-data` &nbsp; removed: owner does not want "Download My Data" in the web or the app (2026-12-08)
- [ ] blocked — `app/notification-preferences.tsx` → `/settings/notifications` &nbsp; app screen is local-only, no backend (Needs human #35)
- [ ] blocked — `app/delete-account.tsx` → `/settings/delete-account` &nbsp; app screen is fake, no backend endpoint (Needs human #35)

## Phase 3 — Business owner

Set-up and profile:

- [ ] skip — `app/business-registration.tsx` &nbsp; nothing opens it; real screen is `create-business-profile`
- [ ] todo — `app/create-business-profile.tsx` → `/create-business-profile`
- [ ] todo — `app/business-complete-profile.tsx` → `/business-complete-profile`
- [ ] todo — `app/edit-business.tsx` → `/edit-business`
- [ ] skip — `app/claim-business/[id].tsx` &nbsp; sample data; nothing opens it
- [ ] skip — `app/touchpoints-verification.tsx` &nbsp; based on subscription data saved only on the phone

Dashboard and insights:

- [ ] skip — `app/bizcom-dashboard.tsx` &nbsp; sample data
- [ ] skip — `app/bizcom/[id].tsx` &nbsp; sample data
- [ ] todo — `app/business-analytics.tsx` → `/business/analytics`

Content (offers, events, posts):

- [ ] todo — `app/(tabs)/content.tsx` → `/business/content`
- [ ] todo — `app/manage-content.tsx` → `/business/manage-content`
- [ ] todo — `app/create-offer.tsx` → `/offers/new`
- [ ] todo — `app/edit-offer/[id].tsx` → `/offers/[id]/edit`
- [ ] todo — `app/create-event.tsx` → `/events/new`
- [ ] todo — `app/edit-event/[id].tsx` → `/events/[id]/edit`
- [ ] todo — `app/create-post.tsx` → `/posts/new`
- [ ] skip — `app/new-post.tsx` &nbsp; sample data; real screen is `create-post`
- [ ] todo — `app/edit-post/[id].tsx` → `/posts/[id]/edit`
- [ ] skip — `app/edit-content-post/[id].tsx` &nbsp; local data only; real post editing is `edit-post`

Rewards and customers:

- [ ] todo — `app/reward-configuration.tsx` → `/business/rewards/configuration`
- [ ] skip — `app/reward-settings.tsx` &nbsp; sample data; real screen is `reward-configuration`
- [ ] skip — `app/simple-reward-setup.tsx` &nbsp; publish has no backend
- [ ] skip — `app/business-rewards/[id].tsx` &nbsp; sample data; customers use `/rewards`
- [ ] ported — `app/invite-customers.tsx` → `/invite-customers` &nbsp; Email / Manual / Upload tabs + sent invites; the owner sends each person's own link from the results list (no Contacts tab, no SMS on the web)
- [ ] todo — `app/business-invite-email.tsx` → `/business-invite/email`
- [ ] todo — `app/business-invite-sms.tsx` → `/business-invite/sms` &nbsp; web version = **email invite**
- [ ] todo — `app/business-invite-whatsapp.tsx` → `/business-invite/whatsapp` &nbsp; web version = **email invite**
- [ ] todo — `app/business-qr/[id].tsx` → `/business-qr/[id]`
- [ ] todo — `app/business-members.tsx` → `/business/members`
- [ ] skip — `app/business-admin-transfer.tsx` &nbsp; sample data; nothing opens it
- [ ] skip — `app/business-inbox.tsx` &nbsp; no data source; real chat is `/messages`

Billing:

- [ ] skip — `app/subscription-plans.tsx` &nbsp; part of the same old plan screens; real billing is `/billing`
- [ ] todo — `app/billing-settings.tsx` → `/billing`
- [ ] todo — `app/business-start-trial.tsx` → `/billing/start-trial`
- [ ] todo — `app/checkout-success.tsx` → `/checkout/success`
- [ ] todo — `app/checkout-cancel.tsx` → `/checkout/cancel`

## Phase 4 — Messaging

- [ ] ported — `app/(tabs)/messages/index.tsx` → `/messages` &nbsp; list + open chat on one page
- [ ] skip — `app/chat/[id].tsx` &nbsp; the app screen runs on sample data; real chat is `/messages`
- [ ] skip — `app/chat-thread/[id].tsx` &nbsp; sample data in the app
- [ ] ported — `app/chat-detail/[id].tsx` → `/messages?type=business|friend&to=<profileId>`
- [ ] ported — `app/referral-chat/[id].tsx` &nbsp; only redirects to chat-detail in the app; covered by `/messages`

## Phase 5 — Admin & AI tools

- [ ] skip — `app/admin-login.tsx` &nbsp; password is written into the app code; do not port
- [ ] skip — `app/admin-dashboard.tsx` &nbsp; sample data
- [ ] todo — `app/ai-studio.tsx` → `/ai-studio`
- [ ] todo — `app/ai-studio-history.tsx` → `/ai-studio/history`

## Not ported (handled by Next.js itself)

- `app/_layout.tsx`, `app/(auth)/_layout.tsx`, `app/(tabs)/_layout.tsx` (the shell is built as part of
  the Phase 2 layout item), `app/(tabs)/feed/_layout.tsx`, `marketplace/_layout.tsx`,
  `messages/_layout.tsx`, `profile/_layout.tsx`, `rewards/_layout.tsx`
- `app/+native-intent.tsx` — mobile deep-link handling, not needed on web

---

## Needs human (agent adds lines here; you resolve them)

1. **Domain conflict — DECIDED (2026-12-04):** put the website on
   `www.touchpoint-app.com`. The backend keeps `touchpoint-app.com` and keeps serving `/b/:id`,
   `/s/:code` and `/.well-known/assetlinks.json`, so the web does NOT rebuild `/b/` or `/s/`.
   `/b/[id]` is therefore not ported (marked `skip`). Remaining step for the owner: DNS and hosting for `www`.
2. **Native-only features — DECIDED:** on the web, anything that reads phone contacts or opens
   SMS / WhatsApp becomes an **email invite** (type an email address, the backend sends the
   invitation; reuse the flows behind `business-invite-email` and `share-email`).
   `scan-coupon` (camera) — DECIDED: on the web the owner types the coupon code (no camera).
3. **Chat — DONE (2026-12-11):** `socket.io-client` added; two-way live chat tested on the cloud
   backend with test accounts. Check before deploying: with more than one backend instance, socket.io
   needs a shared adapter (e.g. Redis) or live messages can be missed (affects the mobile app too).
4. **Deployment — DECIDED:** done manually by you. The agent never deploys. (Remember
   `WEB_ORIGINS` on the production backend must include the website's origin.)
5. **Home page "Log In" link:** like the app, `/` only offers Log In on the last intro slide (the old
   temporary landing page had a Sign in button in the header). Decide whether the web header should
   have one.
6. **Home page wording:** the intro slides use fixed text copied from the app, including point values
   (+50, +100, ...), referral tier names and sample business names (not from the API, not checked
   against real reward settings). The "Profile → Help → Getting Started" note also points to a page
   the web does not have yet. Confirm or give new wording.
7. **Google and OTP sign-in — DECIDED:** neither on the web (both removed from `/sign-in`; leave them
   off the sign-up screens too). The `otp-request` / `otp-verify` items are `skip`.
8. **Invite / share links on sign-in — DONE for customer invites, app referrals and offer / event /
   post shares (2026-12-14):** the website reads `?invite=CODE` on `/sign-in` and `/sign-up`
   (`lib/pendingInvite.ts`), remembers it, and after signing in joins the business (welcome points)
   and opens the right page. **Not handled yet:** business-to-business invites, "scan to subscribe" QR
   links and subscriber referrals (ignored). **Needs you:** set `WEB_APP_URL` (e.g.
   `https://www.touchpoint-app.com`) on the backend, so the backend's `/s/:code` page shows
   "Continue on the web"; without it web visitors cannot reach `?invite=`.
9. **Sign-up has no "detect my location" button on the web:** the app's map-pin button turns the
   phone's position into a city name. In a browser that needs a geocoding service, and the backend
   has none. People type their city. Decide whether to add one.
10. **Sign-up with an invite / share link — DONE (2026-12-14), see #8.** The form sends the right
    code (`customer_invite_code`, `referral_code` or `share_referral_code`), then joins the business and
    shows the welcome-points message.
11. **Mobile bug found while porting (not fixed):** `hooks/useSignUp.ts` does not require a number
    in the password, but the backend does, so the app lets such a password through and then shows the
    server's error. The web form requires the number.
12. **Business sign-up can be left half-done:** it is two calls (create account, then add business).
    If the second fails, the web keeps the visitor on the page and a retry sends only the second.
    If they leave or reload instead, they have a personal account only, the page sends them to
    `/dashboard`, and the web cannot add the business until `/create-business-profile` is ported.
    The page's "finish the rest from your dashboard" wording also points at a placeholder dashboard.
13. **Mobile bugs found while porting business sign-up (from reading the code; not fixed):**
    `hooks/useBusinessSignUp.ts` does not require a number in the password and accepts a 1-letter
    business name, both of which the backend rejects; and it never sets the auth redirect hold, so
    `app/(auth)/_layout.tsx` looks likely to jump to the feed as soon as the account is created,
    hiding the success message or a business-step error. The web form follows the backend rules.
14. **Forgot password on web: two screens ported together** (`/forgot-password` then `/password-reset-sent?email=...`),
    because the flow only works as a pair. After a reset the page shows "Password Updated" and sends the
    visitor to `/sign-in` after 4 seconds. The `next dev` server on port 3001 that was already running did not
    pick up the new `light-green` colour token (a stale stylesheet): restart it to see the pale-green icon circle
    on phones. A production build is fine.
15. **Directory cards now link to `/business-profile/[id]`, which is ported (signed-in only).** The directory still has no sort option (the backend always sorts by subscribers,
    then name) and no city / distance filter (the backend only takes `search`, `category` and `page`, 20 per page).
16. **Site header (new shared `SiteHeader`):** logo, "Businesses", Sign in / Sign up (or Dashboard when signed in),
    used by `app/(app)/businesses/layout.tsx` for now (it will be replaced by the signed-in app shell, and the
    signed-out buttons will no longer be needed there). Confirm the wording and links, and whether `/` should get it too
    (see #5). Business logos use a plain `<img>` (not `next/image`) because the backend host is not allowed in
    `next.config.ts`; add the production image host there if you want optimised images.
17. ~~Server-side loading~~ — removed: `/businesses` now loads in the browser after sign-in (see #18).
18. **Phase 1 pages are not public — resolved for `/businesses` (2026-12-02):** the app shows the directory,
    marketplace, business profile, offers, events and posts only after sign-in, so `/businesses` now lives at
    `app/(app)/businesses/`, wrapped in the new `components/RequireAuth.tsx` (signed-out visitors go to `/sign-in`;
    nothing is loaded for them), is `noindex`, and the server-side cached loaders (`lib/directoryData.ts`) were
    deleted. Port the rest of Phase 1 the same way (inside `(app)`, behind `RequireAuth`) except pages the owner
    confirms as public (privacy policy, terms, help, `b/[id]`). Done too: the backend directory endpoints
    (`GET /businessdirectory` and `/businessdirectory/categories`) now require sign-in (`authenticate`), and
    `RequireAuth` sends signed-out visitors to `/sign-in?next=<page>` so sign-in returns them there
    (`lib/returnTo.ts`, same-site paths only). **Deploy the backend change** or the endpoints stay open.
    Still open: `GET /businesses/:id` (business profile) keeps optional auth for now because the QR landing
    `b/[id]` and shared links may need it.
19. **Business profile on web is the visitor view plus ratings, bookmark and welcome banners (2026-12-02).** Ported: cover/logo/name/category/rating, stats, Subscribe / Unsubscribe,
    Offers / Events / Posts tabs (subscribers and the owner only, like the app; read-only cards, no like/comment/share/save), About (contact + hours),
    ratings and reviews (read, and write / update / remove your own rating: subscribers only, owners cannot rate their own business, up to 300 characters, like the app),
    the bookmark heart (hidden for owners, instant with undo on error), the `?subscribe=1` "Subscribe to X" banner (closable) and the `?welcomePoints=N` "You're now a member" message
    (the sign-in `?next=` return keeps both), Ways to earn and the rewards catalog. **Still not ported - decide / do later:** inline edit mode and the owner tools (edit
    photos, QR code, Invite Customers, Members tab, enable/disable offers; owners just see a note pointing to the app); Message button (waits for chat, #3);
    share and the referral card; likes and comments on the business profile's own cards (the cards only open the page: **offer cards link to `/offers/[id]`, event cards link to `/events/[id]`**; **post cards link to `/posts/[id]`**);
    nothing on the web yet sends visitors here with `?subscribe=1` or `?welcomePoints=N` (the QR landing `b/[id]`, #1, and the invite / share link handling, #8, are not built; the page only reads the params);
    a map for the address (needs a map decision, see `/map`). The review list shows the latest 20 (the app shows 5 written ones; no paging, same as the app's "Planned next").
    The page has a `export const instant = false` because its content only appears after the browser knows the visitor is
    signed in. Also seen (not mine): the dev server logs an "instant navigation" error for `/businesses` for the same reason; fix it the same way if wanted.
20. **Offer page `/offers/[id]` (2026-12-02).** Ported: picture, type badge, % off, title, Hot badge, business strip with "View Business", price and
    discounted price, promo code, valid dates, countdown, "Expiring soon!", "This offer has ended" (disabled or past its end date), description, tags,
    terms, Save / Saved, Subscribe Now (or "You are subscribed"; hidden for the owner, who sees a note), and **likes** (heart, count, list of who liked) and
    **comments** (list, add, reply, like a comment, delete your own, load more comments and replies; the business owner can also delete any comment,
    as the backend allows). The mobile `view-offer.tsx` itself only has Save and Subscribe; the likes and comments follow `engagement.md` (the shared pieces in
    `components/detail/` and the `useLike`, `useSaveToggle`, `useComments` hooks are reused by `/events/[id]` and meant for `/posts/[id]`).
    **Not ported / decide:** share buttons (the app screen has none; the share link domain is still #1); the "Shared with you by" banner (needs the
    share-link handling of #8); the app's fallback stock photo when an offer has no picture (the web shows a green block instead, so no outside image is
    hard-coded); owner tools (enable/disable/edit are `/offers/[id]/edit`, Phase 3). **Backend notes (not changed):** (a) `GET /offers/:id` answers
    500 with the raw database text "invalid input syntax for type uuid" for an id that is not a UUID (the page hides that text and says "Offer not
    available"); it should be a 404. (b) Like the app, a disabled offer can still be opened by its link and shows "This offer has ended". (c) My local
    database does not have the columns of `backend/migrations/019_offers_extra_fields.sql` (offer_type, tags, is_hot, promo_code), so the type badge, Hot
    badge, tags and promo code were not seen in the browser (the code handles them being empty; they follow the app's fields). (d) The "Subscribe Now"
    button was not clicked in the browser because the test account is already subscribed to the test businesses and re-subscribing would change its points.
21. **Event page `/events/[id]` (2026-12-02).** Ported: picture (green block with a calendar when there is none), status pill (Upcoming / Past / Cancelled),
    title, Hot badge, Free / price badge (numbers get a pound sign, like the app), tags, business strip with "View Business", date, start - end time,
    location as plain text, "This event has been cancelled" / "This event has ended" notes, description, Subscribe Now (or "You are subscribed"; hidden for the
    owner, who sees a note), **Share Event** (the browser's share sheet, or copies the same sentence the app shares; no link in it, so the share domain #1 is not
    needed), and **likes**, **comments** and **Save** (shared pieces from the offer page; the owner can delete any comment). Like the app, there is no locked
    state on a single event (anyone signed in who has the link sees it); only the business's Events tab is subscribers-only. The app has no RSVP / attend /
    register button, so none was built. **Not ported / decide:** a map for the address (needs the map decision, see `/map`); add to calendar; the app's
    success strip says "You earned 50 welcome points" as fixed text, which the web leaves out (the amount is not read from the API); owner tools
    (edit / cancel are `/events/[id]/edit`, Phase 3). The shared `DetailHero` got an optional `icon` prop (default unchanged). **Backend notes (not changed):**
    (a) an id that is not a UUID gives the raw database text from `GET /events/:id` (hidden by the page, shown as "Event not available"). (b) My local database
    has no `is_free`, `price`, `tags` or `is_hot` columns on `events` (the migration for them is not applied locally), so the Free / price badge, Hot badge and tags were
    not seen in the browser; the code handles them being empty. (c) "Subscribe Now" was not clicked (the test account would change its points).
22. **Post page `/posts/[id]` (2026-12-02).** Ported: picture, or video (uploaded file plays in the page, YouTube / Vimeo links are embedded, any other link is a "Watch video" card opening a new tab; a green block with an icon when there is no media), title, text, business strip with "View Business", posted date, Active / Inactive pill, **likes** (heart, count, who liked), **comments** (shared with offers / events) and **Save / Saved**. Like the app there is no locked state on a single post: any signed-in visitor with the link sees an active post; a disabled or deleted post answers 404 and the page says "Post not available" (only the owner can open a disabled one). The business profile's Posts tab cards now open this page. Shared `DetailHero` got an optional `icon="post"` value (default unchanged). **Not ported / decide:** share (the app screen has none; link domain is #1); owner tools (edit / disable / delete are Phase 3); the post type (promotion / announcement / general) is not shown, as in the app. **Backend notes (not changed):** (a) `GET /posts/:id` answers 500 with raw database text for an id that is not a UUID (page hides it, shows "Post not available"); should be a 404. (b) My local `posts` table lacks `video_url`, `video_type` and `post_type` (migrations 017 and 020 not applied locally), so video posts were not seen in the browser; the code handles them being empty.
23. **Expired offers / past events hidden from customers (2026-12-03):** the business profile's Offers tab shows only
    active offers and the Events tab only upcoming events; the Active/Expired/All and Upcoming/Past/All filter chips
    were removed (and `FilterChips`). Expired or past items stay reachable by direct link (the pages show "This offer
    has ended" / "This event has ended"). Owners will see past offers/events in the owner screens once those are
    built (Phase 3). The mobile app still has the filter chips; change it too if you want both to match.
24. **App shell (2026-12-07).** `app/(app)/layout.tsx` now holds the sign-in check (`RequireAuth`) and the new `AppHeader` for every signed-in page; the old per-page wrappers were removed and `SiteHeader` was deleted (this closes #16: no signed-out buttons are needed inside the app). Links today: **Home** (`/dashboard`; labelled **Dashboard** for a business profile) and **Explore** (`/businesses`, also highlighted on business, offer, event and post pages), plus the profile name/photo and **Sign out**. On phones the links fold into a burger menu. Other tabs (Rewards, Chat, Profile, and the business Content / Analytics / Members) are omitted until their pages exist: add each to `navItemsFor` in `components/AppHeader.tsx` when ported. **Decide:** (a) profile switching (personal <-> business) is not in the shell, since there is no web switch screen yet (`profiles` comes back from `/auth/session`); (b) the app also bounces a business account that has not finished its name + category step to `create-business-profile` (and hides Chat for business); the web does neither until `/create-business-profile` exists; (c) Chat unread badge waits for chat (#3). **Seen, not mine:** in dev, reloading the page twice in a row on this machine ended in a 401 on `/auth/refresh` and a sign-in page (the first reload refreshed fine); sign-in, client-side navigation and one reload work. Worth checking the refresh-token rotation / cookie handling (and React dev double-effects in `AuthContext`) before deploy. `/dashboard` is now a thin server page (`export const instant = false`) around `components/dashboard/DashboardView.tsx`, its Sign out button moved into the header.
25. **Home feed `/feed` (2026-12-07).** The app's `feed/index.tsx` shows the business dashboard for a business account and `personalised.tsx` (the feed) for a customer; the web does the same: `/feed` is the customer feed, and a business account opening it is sent to `/dashboard`. **Decision on "Home":** for a personal profile the header's **Home** link (and the logo) now point to `/feed`; a business profile keeps **Dashboard** -> `/dashboard`. `/dashboard` sends a personal profile on to `/feed` (after the welcome message, if one is waiting), so sign-in and sign-up, which still go to `/dashboard`, end up on the feed. Ported: offers, events and posts from followed businesses **laid out like an Instagram feed (redesign requested by the owner):** one centred column (about 600px, full width on phones), flat posts with a thin divider, logo with a green ring, business link, tag and time, a large 4:5 (phone) / square picture (green icon block when none), a heart / comment / bookmark row, "N likes" (opens who liked), bold title with a "more" caption, Hot / type / price / promo pills, expiry countdown, and "View all N comments" which opens the comments inline under the post; a post-shaped loading skeleton; a light "Suggestions for you" column on screens 1024px and wider (uses the suggestions already loaded, so it only appears when the server sends some), plus a scrolling row of chips (Trending, Saved, categories), a search box (these two filter the loaded cards in the browser, like the app), more cards loading as you scroll (30 per page, with a Load more button), and, when the person follows nobody, the "Businesses you may like / Popular near you / Trending" suggestions as rows with Subscribe / View profile. A comment added inline does not update the post's comment count until reload. Titles and pictures open `/offers/[id]`, `/events/[id]`, `/posts/[id]`, `/business-profile/[id]`; only active offers and upcoming events show (the server filters, and the page checks the dates again). **Not ported:** the hero banner, value-proposition strip, "set up your business" nudge (the app's is a debug stub), the full-screen swipe viewer and share sheet on cards (cards open the detail page instead), inline comment panel (the comment count opens the item page), the app's own header with notification bell and the community / personalised / notifications sub-feeds (`/feed/community`, `/feed/personalised`, `/notifications` are separate queue rows). **Saved chip:** it filters the cards already loaded, so a card you just un-saved stays until the next reload. **Testing note:** the test account follows no business on the cloud database, so the real run only showed the suggestions view; the card grid, paging, search, and like were checked with the feed response replaced by sample data in the browser (nothing sample is in the code). The like test hit the real `/likes/toggle` with a made-up id and was undone straight after. **Backend notes (not changed):** `POST /likes/toggle` accepts an id that does not exist (it answered success), which could leave stray like rows; and `GET /feed` skips offers/events of a business whose subscription (plan) is not active/trial, so a followed business can vanish from the feed.
26. **Rewards `/rewards` (2026-12-07).** Ported (read-only): total points, current tier badge and progress bar to the next tier, the Bronze-Diamond ladder (from `GET /rewards/tier`; tier colours/icons are the app's table, unknown tier names fall back to grey), points per business (`GET /points/summary`; each card has "View rewards", which opens `/business-profile/[id]` where the rewards catalog is listed), and the latest 20 lines of Recent activity (`GET /points/history`; no paging, same as the app). Loading skeletons, empty states and a plain-words error with "Try again" per section. New header link **Rewards** for personal profiles only. **Business profiles:** in the app this tab is Analytics (and pressing it opens `business-analytics`); the web hides the link and sends a business account opening `/rewards` to `/dashboard` until `/business/analytics` is ported. **Decide:** point the business redirect at analytics once that page exists. **Not ported (separate queue rows):** the per-business **Redeem** button and its bottom sheets (reward list, "Ready to redeem?" confirmation, coupon creation), the **Coupons** button and count badge (`/rewards/coupons`, `/coupon/[id]`). The page shows a disabled "Coupons: coming soon" chip and a note that redeeming is available in the app for now. The tier ladder's reached-colour line, "You are here" tag and desktop two-column layout are web-only touches. The app's purple-ish greys were swapped for the website's tokens. Also changed: the header's account name now only shows from 1024px up (the extra Rewards link made the bar overflow at 768px; the avatar still shows its name on hover). **Testing note:** the test account has real points (small balance, Silver tier), so the real page was loaded read-only; the populated-gold/empty/error states were checked with sample API responses injected in the browser only. Nothing was redeemed. **Seen, not mine:** the first load logs one `400` on `/auth/refresh` before sign-in (no cookie yet), expected.
27. **Notifications `/notifications` (2026-12-07).** Ported: Today / Earlier groups (as in the app), unread rows highlighted with a dot, tap marks the notification read and opens its page, "Mark all as read", Load more (the backend pages by `limit`/`offset`, 20 per page), loading skeleton, empty state and error with "Try again". The header has a new **bell with an unread-count badge** (all sizes, personal and business profiles, as in the app's feed and dashboard headers); the count loads on page open and when the browser tab regains focus (no timer). **Tapping goes to:** new offer / offer referral -> `/offers/[id]`; new event -> `/events/[id]`; everything else with a business -> `/business-profile/[id]`. `reward_redeemed` with a coupon -> `/coupon/[id]` (added with #28). **Not linked yet (marked read, stays on the page, row shows no link):** `new_message` (the app opens chat). The app has no delete and no preferences link on this screen, so none was built (`notification-preferences` is a separate screen). **Backend note (not changed):** `GET /notifications/mine` has no total, so the web shows Load more whenever a page comes back full (20), and may show it once with nothing behind it. **Testing note:** the test account has real unread notifications on the cloud database; the real page was loaded read-only and nothing was marked read. Mark-read, mark-all, load more, empty and error states were checked with the notification API responses replaced in the browser only (nothing sample is in the code). A stray empty `web/ns.log` from the test server may remain: delete it.
28. **Redeem flow, Coupons `/rewards/coupons` and `/coupon/[id]` (2026-12-07).** Ported as one set, after the backend added `GET /coupons/mine` and `GET /coupons/:id`. **Where redeem lives:** in the app it is on the Rewards tab (each business card has a **Redeem** button that opens a sheet), not on the business profile, so the web does the same: `/rewards` cards now have **Redeem** (the business name links to its profile) and open a pop-up (`components/coupons/RedeemDialog.tsx`): pick a reward (cost, greyed out with "Need N pts" when not affordable, empty and error states), **Generate Coupon**, then "Ready to redeem?" (30 minutes, countdown starts on confirm, "N points will be deducted now. If the coupon expires or is not used, the points are not refunded."). On success the points, activity, tier and coupons are loaded again and `/coupon/[id]` opens. A refused redeem (402 "Insufficient points") shows "You do not have enough points for this reward yet." in the pop-up and reloads the balance; other errors show the server's words. As in the app, if an active coupon for the same reward already exists it is opened instead of buying another. **`/rewards/coupons`:** the app's flat list (not tabs): count and "N active" pill, the amber "Use your coupon within 30 minutes" / red "Hurry" banner, a grid (1/2/3 columns) of cards with business logo, reward, status pill (Active/Expired/Used), code with Copy, live "Expires in m:ss", loading skeleton, empty ("No coupons yet" + Go to Rewards) and error with Try again. The **Coupons** button on `/rewards` is a real link with the active-coupon count badge (from `/coupons/mine`). **`/coupon/[id]`:** business (logo, link to its profile), reward type, name, description, points spent (-N pts), redeemed and valid-until times, a QR of the coupon code (`qrcode-generator`), the big code with Copy, a live countdown (turns red under 5 minutes with "expiring soon"), REDEEMED / EXPIRED stamps on the QR, and a friendly "Coupon not found" page (404 from the server). While active the page re-reads the coupon every 10 seconds (so it flips to Used after the business scans it); when the countdown hits zero it calls `POST /coupons/:id/expire-check` once and re-reads. Expired text says **"Your points have not been refunded"** everywhere (owner rule). No customer-side "mark as used" button (business scans it). **Business accounts** are redirected to `/dashboard` on `/rewards/coupons` and `/coupon/[id]` (the app's Rewards tab is Analytics for them). The `reward_redeemed` notification with a `coupon_id` now opens `/coupon/[id]` (see #27). The header's Rewards link also stays highlighted on coupon pages. **Package added with approval:** `qrcode-generator` (web/package.json, web/bun.lock). **Not done / differences from the app:** no confetti or "Reward Redeemed" overlay (it only fires in the app when a business scans the coupon), no screen-brightness or keep-awake (not possible in a browser), no "Scan QR / type code" chips. **Local test notes:** tested end to end against a local backend and local database (redeemed one Garden Land reward once; the test account had 0 points there, so 10 points were added with one `adjust` row in the local `points_transactions` table first). Insufficient points, the zero countdown, and the list error and empty states were checked with API responses replaced in the browser only. **Seen, not mine:** the local backend's `GET /feed` returns 500 for that account, and the first `/auth/refresh` before sign-in returns 400 (no cookie yet, expected).
29. **Deploy the cloud backend before the web coupon pages work against the cloud.** `GET /coupons/mine` and `GET /coupons/:id` exist in the local backend code but are not deployed: on the cloud they 404 ("Route not found"), so `/rewards/coupons` shows an error with Try again, `/coupon/[id]` shows "Coupon not found", and the Coupons badge on `/rewards` stays hidden. Redeeming itself uses the existing endpoints and works on the cloud, but its new coupon page then shows "Coupon not found" until the deploy. Deploy the backend (with the coupons module changes) first, then check `/rewards/coupons` on the cloud.
30. **Map `/map` is blocked (2026-12-07).** The app's `app/full-map.tsx` is a mock: it draws a fake map from `@/mocks/data` (businessLocations, neighborhoods, searchableLocations) and calls no backend, so there is nothing real to copy. The database has `businesses.latitude` / `longitude` (and a GiST index), but **no endpoint returns them**: `GET /businessdirectory` and the public business profile do not send coordinates, and the business create/edit Joi schema does not accept them, so no business has coordinates saved. **Needs from you (backend, not touched):** (a) let business create/edit save `latitude` / `longitude` (e.g. geocode the address, or send them from the device like sign-up does for profiles); (b) add them to `GET /businessdirectory` (or a new "nearby" endpoint with lat / lng / radius, using `ll_to_earth`) and to the business profile response. **Decide:** the app's screen filters by radius and neighbourhood and has a "search area" picker; none of that has a real data source yet. **Map library recommendation once data exists:** Leaflet + OpenStreetMap, packages `leaflet`, `react-leaflet`, `@types/leaflet` (no API key, nothing installed yet; the app uses no Google Maps key, only `expo-location`). The "View on map" link in the directory header was not added.
31. **Privacy, Terms and Help pages (2026-12-07).** Ported as public pages in a new `(public)` route group (header: signed-out = logo + Sign in/Sign up, signed-in = normal app header; footer Privacy · Terms · Help, also added at the bottom of the signed-in `(app)` layout). Legal wording copied word for word, including "Last updated: January 1, 2025", the "mobile application" wording and the contact addresses privacy@/legal@/support@touchpoint.app and phone +1 (800) 123-4567 (all placeholders from the app; the owner should confirm the real addresses, the domain is www.touchpoint-app.com). Left out: App Version (describes the mobile app) and Rate the App (a native store action; the app only logs it). The app does not link Terms/Privacy on sign-up/sign-in, so no links were added there.
32. **Profile pages `/profile`, `/user-profile`, `/my-profile`, `/public-profile` (2026-12-07).** In the app the Profile tab (`(tabs)/profile/index.tsx`) just renders `user-profile.tsx`, so the web shows the same page at both addresses (`/user-profile` adds a Back arrow, like the app does when it is opened from another page). Page: photo, name, email, "Member since", points / subscribed / redeemed / tier badge tiles, tier card (links to `/rewards`, where the ladder is), a Settings menu in the app's order and a web-only Shortcuts group (Rewards, Coupons, Notifications, Explore, Privacy Policy, Terms). **Menu entries that are "Coming soon" (greyed, not links) until their page exists:** Bookmarks (`/saved`), My Subscriptions (`/subscribed-businesses`), Trusted Friends (`/my-referrals`), Create Business Profile (`/create-business-profile`), Messages (chat, #3), Privacy & Security (`/settings/privacy-security`); business version: Edit Business Profile (`/edit-business`), Analytics & Reports, Reward Configuration, Scan Customer Coupon, Plan & Billing, Messages, Privacy & Security. Live entries: Edit Profile, Help & Support, Log out (confirmation pop-up as in the app) and the shortcuts. **Profile switching is still not built:** the app's pill / "Personal Profile" switcher is shown as a disabled "Switch: coming soon" chip. **Business account:** the app shows the business version of this same screen, so the web does too (subscribers / posts / redemptions from `GET /businesses/me/dashboard-summary`, "Business since", business menu above); `/my-profile` redirects a business account to `/profile` (the app's Edit Business Profile is `/edit-business`, not ported). Header: new **Profile** link after Rewards for personal profiles; between 768px and 1023px there was not enough room (the bar overflowed by 44px), so there the link is hidden and the **avatar / name opens `/profile`** (at 1024px and up both exist; the avatar link is also there for business accounts). **`/my-profile`:** react-hook-form + zod (name 2-100, phone 10-15 digits, bio 500, city / state / country 100, same as the backend), two-column wide card, interests chips (`GET /profile/interests`), photo picker with preview (JPG / PNG / WebP, 5MB, same checks as the app); like the app the picture is uploaded only on Save (`POST /profile/me/avatar-upload` multipart, then `PATCH /profile/me/avatar`, then `PUT /profile/me`), then the session is re-read so the header shows the new name and photo. It stays on the page with a "Profile updated successfully!" notice and a Back link (the app jumps to `/user-profile`). Differences from the app: Country / State / City are plain text boxes (the app has an autocomplete from the `country-state-city` package, not installed; **decide** whether to add it); emptied phone, bio, country, state and city are really cleared (the app drops empty values and keeps the old ones). The app has no email / phone verification on this screen, so none was left out. **`/public-profile?profileId=<id>`:** same query name as the app's route param; shows photo, name, "Member since", "You referred this person / They referred you", businesses and rewards-redeemed counts, "How you're connected" (found by looking the person up in `GET /referrals/mine`, the app's fallback path; the app's other path, passing the referral details in the address, is not needed) and Businesses in common (cards link to `/business-profile/[id]`). No tier or points are shown (the app does not show them). No Message / Invite buttons (the app has none on this screen; chat does not exist). Error and "Profile not found" states: the backend answers 404 for an unknown id. **Backend note (not changed):** `POST /profile/me/avatar-upload` writes to the real Google Cloud Storage bucket even when the backend runs locally (`uploadFileToGCS`), so a local test upload ends up in the cloud bucket: the upload was NOT done for real in testing, the browser response was replaced. **Seen, not mine:** the local backend's `GET /feed` returns 500 for the test account.
33. **Bookmarks `/saved` (2026-12-07).** Ported with the app's four tabs (Favourites, Saved Offers, Events, Posts; cards in a 1/2/3 column grid, counts on the tabs, loading skeleton, empty state with button, error with Try again). Cards open `/business-profile/[id]`, `/offers/[id]`, `/events/[id]`, `/posts/[id]`; the heart / bookmark button on a card removes it at once (put back with a message if the server refuses). The Profile menu entry "Bookmarks" is now a real link. **Same as the app:** a saved offer whose end date has passed stays in the list, faded, marked EXPIRED, "Offer ended", and is not a link; events are split Upcoming / Past by the server `status`; business accounts are sent to `/dashboard` (the app only shows Bookmarks in the customer menu). **Differences:** past events say "Ended" (the app says "Attended"); events have a remove button (the app's Events tab has none although its hook supports it); empty Favourites button goes to `/businesses` (app: marketplace, not ported). **Backend notes (not changed):** `GET /saved-events/my-events` and `my-posts` hide cancelled events / disabled posts, so those silently vanish from the list; a saved event keeps `status = upcoming` after its date if nothing updates it, so it stays under "Upcoming". **Seen, not mine:** the top bar overflows the page by about 13px at exactly 1024px wide (the Sign out button; also on `/rewards`), and the local backend's `GET /feed` returns 500.
34. **My Subscriptions `/subscribed-businesses` (2026-12-07).** Ported from `app/subscribed-businesses.tsx` ("My Business Community" in the app; the website calls it My Subscriptions like the Settings entry): header with count, search (name or description), category chips, 1/2/3 column cards (cover, logo, name linking to `/business-profile/[id]`, category and "Joined" date, rating, description, Points and Active Offers), Unsubscribe with the app's "Unsubscribe?" confirmation (undone with a message if the server refuses), empty state with "Explore Businesses" and error state with Try again. The "My Subscriptions" entry in `/profile` now links here; no header link. Business accounts are sent to `/dashboard` (the app's business profile menu does not offer this screen). **Left out on purpose:** the **Message** button is shown disabled with "Soon" (the app's message sheet is built on a fake chat history, and chat waits for #3); the **tier badge / Tier stat** (the app hard-codes "Bronze" for every business, there is no per-business tier in the API, so showing it would be made-up data); the tag pills (the app always passes an empty list). The app has no link from this list to `/manage-subscription`, so none was added (that screen is reached from the Community feed's "Subscriptions" tile; wire it when `/manage-subscription` is ported). **Seen, not mine:** re-subscribing through the API gives the row a fresh "Joined" date; the top bar overflows the page by about 13px at exactly 1024px wide (same as #33).
35. **Account & settings pages (2026-12-08): 3 ported, 2 blocked, 1 removed.** Ported: `/settings/privacy-security` (the list: Change Password, Active Sessions; "Download My Data" was removed later at the owner's request, in the web and the app), `/settings/change-password` (same rules and messages as the app, strength bar, show/hide eyes; a wrong current password shows under the Current Password box; success goes back to Privacy & Security with a "Password updated" notice), `/settings/active-sessions` (list, "Sign Out Device" question, a refused sign-out shows its error inside the question). All three work for personal and business accounts (the app offers Privacy & Security in both menus and the backend uses the user id; only tested with a personal account). "Privacy & Security" in `/profile` is now a live link for both account types; no header link. **Blocked (not built): `/settings/notifications` and `/settings/delete-account`.** In the app both screens are fake: Notification Preferences keeps its switches only in phone memory (nothing is saved, no backend exists; the profile menu no longer links to it, only the side drawer's "Settings" row does) and Delete Account only logs and shows "Account Deleted" without deleting anything (no endpoint exists; the app removed the link from Privacy & Security, see auth.md). Porting them would make the website claim things that did not happen. **You decide / backend needed:** (a) a notification-preferences table and endpoints, and which switches are real; (b) a real delete-account endpoint (hard delete or anonymise, see auth.md) with password and typed "DELETE" checks. Also left out: the app's "Activity Status" switch on Privacy & Security (local only, never saved). **Backend issues seen (not changed):** (1) `GET /auth/sessions` only knows "this device" from a `currentRefreshToken` query value, but on the website the refresh token is an httpOnly cookie the page cannot read, so `isCurrent` is always false for web visitors. The page copes: it lists every device under "Signed-in devices" with a warning, and after any sign-out it asks for a new access token; if that fails the visitor is signed out cleanly and sent to `/sign-in`. A one-line backend fix (`currentRefreshToken || req.cookies.refreshToken` in `listSessionsHandler`) would give the website the app's "Current Session / This device" view. (2) Renewing a login (`POST /auth/refresh`) writes a new `refresh_tokens` row without `device_info` / `ip_address`, so web sessions show as "Unknown device" after the first renewal (and the list ids change on every renewal). Copy both values to the new row. (3) A wrong current password makes the shared client try one silent refresh and send the request a second time (it treats any 401 as an expired login); harmless, but the 401 shows twice in the network tab. (4) The data export reads only the active profile's data and the `points` array can be empty (known gap in auth.md).
36. **My Referrals `/my-referrals`, Invite Friends `/invite-friends/contacts`; `/invite` blocked (2026-12-09).** **`/my-referrals`** (the app's "Trusted Friends" / "My Referrals"): count chip ("N Friends"), search (waits 300ms, searched by the server), All / Joined via me / I joined via chips, a 1/2/3 column grid of cards (avatar, name, "Joined: date", TouchPoint or Business badge, "Referred to TouchPoint / <business>", "Joined" chip), tap on the person opens `/public-profile?profileId=...`, loading skeleton, empty state ("No referrals yet" + Invite Friends), "No matches" and an error with Try again. **`/invite-friends/contacts`**: your referral link and code (`GET /referrals/my-code`) each with a Copy button ("Copied", with a fallback for browsers that block the clipboard), an "Invite by email" box (react-hook-form + zod) that opens the visitor's own email app through a `mailto:` link with the app's subject and sentence, plus "Copy message" in case no email app opens, and a "How it works" strip. **The "Trusted Friends" entry in `/profile` is now a real link** (it was "Coming soon"). The app's Settings list has no "Invite Friends" entry, so nothing else was wired; no header link. Small shared changes: `components/coupons/CopyCodeButton.tsx` got a `label` prop and the clipboard fallback (`lib/clipboard.ts`, coupon pages unchanged), `useMyReferrals`, `useInviteLink`, `useInviteByEmail` hooks, and `usePublicProfile` now calls `fetchMyReferrals()` with no arguments (the service gained `direction` / `search` parameters). **Left out / decide:** (a) **No email is sent by the backend.** The only mail code is `backend/src/utils/mailer.js` (used by password reset); no endpoint sends a friend an invitation, so the web opens the visitor's email app instead and nothing is sent from the server. If you want "type an address and we send it", the backend needs a new endpoint (e.g. `POST /referrals/invite-email` with rate limits). (b) **No contacts import, SMS or WhatsApp** (decided in #2). (c) **`/invite` is blocked:** `app/invite.tsx` (about 1,700 lines, reached from the Community feed's "Invite a Friend" / "Invite new BizCom members" and from onboarding) is entirely mock: contacts come from `mocks/data` (`phoneContacts`, `bizComs`, `personalUsers`), invitation codes (`TP-ARV-2026-001`) are made in a local context (`contexts/InvitationContext.ts`, AsyncStorage) and the "send" step is a fake SMS animation. It calls no backend. The real "invite a friend" flow is the contacts screen above. Decide whether the app should point those two entries at `/invite-friends/contacts` and whether this screen should be removed or rebuilt around real data. (d) **Chat:** the card's "Chat Now" is a disabled "Chat · Soon" (chat is #3, and the app's chat there is a local mock). (e) **Business name does not link to its page:** `GET /referrals/mine` returns `business_name` but no business id, so a business row cannot open `/business-profile/[id]`; adding `business_id` to the rows is a backend change. (f) The app shows no points for referrals (no points crediting exists, see invite-friends.md), so none are shown; the "N Friends" chip counts the rows in the current filter, like the app. (g) **Business accounts:** the app's business menu has no Trusted Friends / Invite Friends entry, but the screens are not blocked by a rule, and the backend works from the active profile for either type. The web sends a business account to `/dashboard` from both pages (same as My Subscriptions); decide whether a business should have these screens (its code would be a business profile's own app code). (h) The invite link is `SHARE_BASE_URL/s/<code>` from the backend; the production domain / `/s/` landing is #1 (the local backend's `SHARE_BASE_URL` is the production domain, so the copied link is already `https://touchpoint-app.com/s/FR-...`). **Testing:** local backend + local database (account already had an app code and one referral, so **no rows were created, changed or deleted**); the cloud was only loaded read-only (`GET /referrals/mine` on `/my-referrals`; `/invite-friends/contacts` was never opened on the cloud because `GET /referrals/my-code` creates a code). The local backend has no SMTP settings. Populated, empty, search-no-match, error and loading states were checked with the referrals API responses replaced in the browser only (nothing sample is in the code). **Seen, not mine:** first `/auth/refresh` before sign-in answers 400 (no cookie yet) and a 401 once on the first cloud page load.
