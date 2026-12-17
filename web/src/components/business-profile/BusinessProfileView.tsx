"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Building2, Check, Gift, Heart, Loader2, Lock, Share2, Tag, Trophy, Users, Zap, MessageCircle, QrCode, UserPlus } from "lucide-react";
import { useBusinessProfile } from "@/hooks/useBusinessProfile";
import { useBusinessContent } from "@/hooks/useBusinessContent";
import { useSubscription } from "@/hooks/useSubscription";
import { useSavedBusiness } from "@/hooks/useSavedBusiness";
import { AboutTab, EventsTab, OffersTab, PostsTab, ReviewsSection } from "./ContentTabs";
import { formatNumber, initials } from "./format";
import { EmptyBox, LockedBox, Panel, SectionError, SectionLoading, Stars } from "./parts";
import { RatingForm } from "./RatingForm";
import { SubscribeBanner, SuccessBanner } from "./WelcomeBanner";

type TabKey = "offers" | "events" | "posts" | "about";
const TABS: { key: TabKey; label: string }[] = [
  { key: "offers", label: "Offers" },
  { key: "events", label: "Events" },
  { key: "posts", label: "Posts" },
  { key: "about", label: "About" },
];

// Business profile (web version of app/business-profile/[id].tsx): cover and header on top, then
// the tabs and reviews in the main column and the facts, subscribe button and rewards at the side.
// Editing, the owner tools, and sharing are not on the web yet (see PORTING.md).
// Address options (same names as the app): ?subscribe=1 shows the "Subscribe" banner, and
// ?welcomePoints=50 shows the "You're now a member" message.
export function BusinessProfileView({ id }: { id: string }) {
  const profile = useBusinessProfile(id);
  const { business, isOwner } = profile;
  const [tab, setTab] = useState<TabKey>("offers");
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  // Options from the page address (see the comment above the component).
  const searchParams = useSearchParams();
  const wantsSubscribeBanner = searchParams.get("subscribe") === "1";
  const welcomePointsParam = searchParams.get("welcomePoints");
  const [subscribeBannerClosed, setSubscribeBannerClosed] = useState(false);
  const [subscribedNoticeClosed, setSubscribedNoticeClosed] = useState(false);
  const [welcomeNoticeClosed, setWelcomeNoticeClosed] = useState(false);
  const [subscribedFromBanner, setSubscribedFromBanner] = useState(false);

  // Owners can always see their content; everyone else has to subscribe first (like the app).
  const sub = useSubscription(id, Boolean(business) && !isOwner);
  const unlocked = isOwner || sub.isSubscribed;
  const content = useBusinessContent(id, Boolean(business) && unlocked);
  const saved = useSavedBusiness(id, Boolean(business) && !isOwner);

  if (profile.isLoading) return <ProfileSkeleton />;

  if (profile.errorMessage) {
    return (
      <Shell>
        <SectionError message={profile.errorMessage} onRetry={profile.retry} />
      </Shell>
    );
  }

  // The backend gives no business to visitors until the business has finished setting up.
  if (!business) {
    return (
      <Shell>
        <EmptyBox
          icon={<Lock size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
          title="This business isn't available yet"
          hint="This business hasn't finished setting up yet. Check back once it's live."
        />
      </Shell>
    );
  }

  const rewards = profile.rewards;
  const cfg = rewards?.config ?? null;
  const earnRows = [
    { key: "welcome", label: "Welcome points", value: cfg?.welcome_bonus_points ?? 0, Icon: Gift, tint: "bg-[#FEF3C7] text-[#B7791F]" },
    { key: "referral", label: "Referral points", value: cfg?.referral_bonus_points ?? 0, Icon: Users, tint: "bg-light-green text-brand-dark" },
    { key: "share", label: "Sharing points", value: cfg?.share_points ?? 0, Icon: Share2, tint: "bg-[#DBEAFE] text-[#2563EB]" },
  ];

  // Welcome messages from the page address. The points are read as a plain whole number only.
  const welcomePoints = welcomePointsParam && /^\d{1,9}$/.test(welcomePointsParam) ? Number(welcomePointsParam) : 0;
  const showWelcomeNotice = welcomePointsParam !== null && !welcomeNoticeClosed;
  const showSubscribeBanner = wantsSubscribeBanner && !subscribeBannerClosed && !isOwner && !sub.statusLoading && !sub.isSubscribed;
  const showSubscribedNotice = subscribedFromBanner && sub.isSubscribed && !subscribedNoticeClosed;

  return (
    <Shell>
      {showWelcomeNotice ? (
        <SuccessBanner
          message={
            welcomePoints > 0
              ? `You're now a member of ${business.name}! You've been credited ${welcomePoints} welcome points.`
              : `You're now a member of ${business.name}!`
          }
          onDismiss={() => setWelcomeNoticeClosed(true)}
        />
      ) : null}
      {showSubscribeBanner ? (
        <SubscribeBanner
          name={business.name}
          points={cfg?.welcome_bonus_points ?? business.welcome_bonus_points}
          busy={sub.isToggling}
          onSubscribe={() => {
            setSubscribedFromBanner(true);
            sub.subscribe();
          }}
          onDismiss={() => setSubscribeBannerClosed(true)}
        />
      ) : null}
      {showSubscribedNotice ? (
        <SuccessBanner message={`You're now subscribed to ${business.name}!`} onDismiss={() => setSubscribedNoticeClosed(true)} />
      ) : null}

      {/* Cover picture with the logo overlapping its bottom edge */}
      <div className="relative">
        <div className="relative h-44 overflow-hidden rounded-[20px] bg-gradient-to-br from-primary to-brand-dark sm:h-56 lg:h-64">
          {business.cover_url && !coverFailed ? (
            // eslint-disable-next-line @next/next/no-img-element -- backend-hosted cover; the backend host is not set up for next/image
            <img src={business.cover_url} alt="" onError={() => setCoverFailed(true)} className="size-full object-cover" />
          ) : null}
          <div className="absolute inset-0 bg-black/10" aria-hidden />
        </div>
        <BackLink />
        {!isOwner ? (
          <BookmarkButton isSaved={saved.isSaved} isSaving={saved.isSaving} onToggle={saved.toggle} error={saved.errorMessage} onCloseError={saved.clearError} />
        ) : null}
      </div>

      <header className="relative -mt-12 flex flex-col gap-3 px-2 sm:px-6 md:flex-row md:items-start md:gap-6">
        <div className="size-24 shrink-0 overflow-hidden rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.16)] ring-4 ring-white sm:size-28">
          {business.logo_url && !logoFailed ? (
            // eslint-disable-next-line @next/next/no-img-element -- backend-hosted logo; the backend host is not set up for next/image
            <img src={business.logo_url} alt={`${business.name} logo`} onError={() => setLogoFailed(true)} className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center bg-light-green text-[28px] font-bold text-brand-dark" aria-hidden>
              {initials(business.name) || <Building2 />}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1 md:pt-14">
          <h1 className="text-[26px] leading-tight font-bold break-words text-foreground sm:text-[30px]">{business.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            {business.category_name ? (
              <span className="flex items-center gap-1.5 rounded-md bg-light-green px-2.5 py-1 text-[13px] font-semibold text-brand-dark">
                <Tag size={12} aria-hidden />
                {business.category_name}
              </span>
            ) : null}
            <span className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <Stars rating={business.avg_rating} />
              {business.rating_count > 0 ? (
                <span>
                  <span className="font-semibold text-foreground">{business.avg_rating.toFixed(1)}</span> ({business.rating_count})
                </span>
              ) : (
                <span>No ratings yet</span>
              )}
            </span>
          </div>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:items-start">
        {/* Facts and Subscribe come first on phones; on desktop they sit in the right column, with the rewards under them. */}
        <section className="lg:col-start-2 lg:row-start-1 rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
            <dl className="grid grid-cols-3 divide-x divide-hairline text-center">
              <Stat icon={<Users size={16} />} value={formatNumber(business.subscriber_count)} label="Subscribers" />
              <Stat icon={<Tag size={16} />} value={String(business.active_offer_count)} label="Active offers" />
              <Stat icon={<Gift size={16} />} value={String(cfg?.welcome_bonus_points ?? business.welcome_bonus_points)} label="Welcome pts" />
            </dl>

            {isOwner ? (
              <div className="mt-4 flex flex-col gap-3">
                <Link
                  href="/invite-customers"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  <UserPlus size={16} aria-hidden /> Invite Customers
                </Link>
                <Link
                  href={`/business-qr/${business.id}`}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-brand-dark/40 bg-white px-6 text-[15px] font-bold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  <QrCode size={16} aria-hidden /> My QR Code
                </Link>
                <p className="rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">
                  This is your business. Editing, offers, events, posts and members are managed in the TouchPoints app for now.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                {sub.statusLoading ? (
                  <div className="h-11 animate-pulse rounded-full bg-input-fill" aria-label="Checking your subscription" />
                ) : sub.isSubscribed ? (
                  <>
                    <p className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-light-green px-5 text-[15px] font-bold text-brand-dark">
                      <Check size={16} aria-hidden /> Subscribed
                    </p>
                    <Link
                      href={`/messages?type=business&to=${encodeURIComponent(business.profile_id)}`}
                      className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                    >
                      <MessageCircle size={16} aria-hidden /> Message
                    </Link>
                    <button
                      type="button"
                      onClick={sub.unsubscribe}
                      disabled={sub.isToggling}
                      className="min-h-11 cursor-pointer rounded-full text-[14px] font-semibold text-muted-foreground underline-offset-2 outline-none transition hover:text-destructive hover:underline focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {sub.isToggling ? "Unsubscribing..." : "Unsubscribe"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={sub.subscribe}
                    disabled={sub.isToggling}
                    className="min-h-11 cursor-pointer rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sub.isToggling ? "Subscribing..." : "Subscribe"}
                  </button>
                )}
                {sub.errorMessage ? (
                  <p role="alert" className="rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                    {sub.errorMessage}
                  </p>
                ) : null}
              </div>
            )}
          </section>


        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div>
            <div role="tablist" aria-label="Business sections" className="mb-5 flex gap-1 overflow-x-auto border-b border-hairline">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  id={`tab-${t.key}`}
                  role="tab"
                  type="button"
                  aria-selected={tab === t.key}
                  aria-controls="business-tabpanel"
                  onClick={() => setTab(t.key)}
                  className={`-mb-px min-h-11 shrink-0 cursor-pointer border-b-[3px] px-4 text-[15px] font-semibold outline-none transition focus-visible:bg-light-green sm:px-6 ${
                    tab === t.key ? "border-primary text-brand-dark" : "border-transparent text-muted-foreground hover:text-brand-dark"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div id="business-tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
              {tab === "about" ? (
                <AboutTab business={business} address={profile.address} hours={profile.hours} />
              ) : !unlocked ? (
                <LockedBox what={tab === "offers" ? "Offers" : tab === "events" ? "Events" : "Posts"} />
              ) : tab === "offers" ? (
                <OffersTab section={content.offers} />
              ) : tab === "events" ? (
                <EventsTab section={content.events} />
              ) : (
                <PostsTab section={content.posts} />
              )}
            </div>
          </div>

          <ReviewsSection
            average={business.avg_rating}
            count={business.rating_count}
            breakdown={profile.breakdown}
            reviews={profile.reviews}
            loading={profile.reviewsLoading}
            error={profile.reviewsError}
            canRate={unlocked && !isOwner}
          >
            <RatingForm
              businessId={id}
              businessName={business.name}
              isOwner={isOwner}
              isSubscribed={sub.isSubscribed}
              subscriptionLoading={sub.statusLoading}
            />
          </ReviewsSection>
        </div>
        <aside className="flex flex-col gap-4 lg:col-start-2 lg:row-start-2">
          <Panel title="Ways to earn" icon={<Zap size={16} className="text-gold" fill="currentColor" aria-hidden />}>
            {profile.rewardsLoading ? (
              <SectionLoading label="Loading..." />
            ) : profile.rewardsError ? (
              <p role="alert" className="text-[14px] text-destructive">{profile.rewardsError}</p>
            ) : !cfg ? (
              <p className="text-[14px] text-muted-foreground">No earning rules configured yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-hairline">
                {earnRows.map(({ key, label, value, Icon, tint }) => (
                  <li key={key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${tint}`}>
                      <Icon size={17} aria-hidden />
                    </span>
                    <span className="flex-1 text-[15px] font-semibold text-foreground">{label}</span>
                    {value > 0 ? (
                      <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${tint}`}>+{value} pts</span>
                    ) : (
                      <span className="text-[13px] text-placeholder">Not offered</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {rewards && rewards.rewards.length > 0 ? (
            <Panel title="Rewards you can unlock" icon={<Trophy size={16} className="text-gold" aria-hidden />}>
              <ul className="flex flex-col divide-y divide-hairline">
                {rewards.rewards.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold break-words text-foreground">{r.name}</p>
                      {r.description ? <p className="line-clamp-2 text-[13px] break-words text-muted-foreground">{r.description}</p> : null}
                    </div>
                    <span className="shrink-0 rounded-full bg-[#FEF3C7] px-3 py-1 text-[13px] font-bold text-[#B7791F]">{r.points_required} pts</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </aside>
      </div>
    </Shell>
  );
}

// Page frame: white background, content kept to about 1200px wide.
function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-5 pb-12 md:px-6 md:py-6">{children}</main>;
}

// Round "back to the directory" button on the cover picture.
function BackLink() {
  return (
    <Link
      href="/businesses"
      className="absolute top-3 left-3 flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-black/50 px-4 text-[14px] font-semibold text-white outline-none backdrop-blur transition hover:bg-black/65 focus-visible:ring-4 focus-visible:ring-white/60"
    >
      <ArrowLeft size={16} aria-hidden />
      Businesses
    </Link>
  );
}

// Heart button on the cover (the app's bookmark): filled red when saved. A failed save shows a small message under it.
function BookmarkButton({
  isSaved,
  isSaving,
  onToggle,
  error,
  onCloseError,
}: {
  isSaved: boolean;
  isSaving: boolean;
  onToggle: () => void;
  error: string | null;
  onCloseError: () => void;
}) {
  return (
    <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={onToggle}
        disabled={isSaving}
        aria-pressed={isSaved}
        aria-label={isSaved ? "Remove bookmark" : "Bookmark this business"}
        title={isSaved ? "Remove bookmark" : "Bookmark this business"}
        className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-[0_2px_8px_rgba(0,0,0,0.16)] outline-none transition hover:bg-white focus-visible:ring-4 focus-visible:ring-white/70 disabled:cursor-wait"
      >
        {isSaving ? (
          <Loader2 size={20} className="animate-spin text-muted-foreground" aria-hidden />
        ) : (
          <Heart size={20} className={isSaved ? "text-destructive" : "text-[#888780]"} fill={isSaved ? "currentColor" : "none"} aria-hidden />
        )}
      </button>
      {error ? (
        <p role="alert" className="flex max-w-[260px] items-start gap-2 rounded-xl bg-white px-3 py-2 text-[13px] text-destructive shadow-[0_6px_18px_rgba(0,0,0,0.16)]">
          <span className="min-w-0 break-words">{error}</span>
          <button type="button" onClick={onCloseError} aria-label="Dismiss" className="cursor-pointer font-bold outline-none focus-visible:underline">
            ×
          </button>
        </p>
      ) : null}
    </div>
  );
}

// One number with an icon and a label in the stats row.
function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-1">
      <span className="text-brand-dark">{icon}</span>
      <dd className="order-2 text-[20px] leading-none font-bold text-foreground">{value}</dd>
      <dt className="order-3 text-[12px] text-muted-foreground">{label}</dt>
    </div>
  );
}

// Grey placeholder shapes while the business loads.
function ProfileSkeleton() {
  return (
    <Shell>
      <div role="status" aria-label="Loading business">
        <div className="h-44 animate-pulse rounded-[20px] bg-input-fill sm:h-56 lg:h-64" />
        <div className="-mt-12 flex items-end gap-4 px-2 sm:px-6">
          <div className="size-24 shrink-0 animate-pulse rounded-full bg-hairline ring-4 ring-white sm:size-28" />
          <div className="mb-2 h-8 w-48 animate-pulse rounded-lg bg-input-fill" />
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-64 animate-pulse rounded-[20px] bg-input-fill" />
          <div className="h-64 animate-pulse rounded-[20px] bg-input-fill" />
        </div>
      </div>
    </Shell>
  );
}
