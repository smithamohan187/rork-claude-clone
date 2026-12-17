"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  CircleHelp,
  Compass,
  CreditCard,
  FileText,
  Gift,
  LayoutDashboard,
  MessageSquare,
  QrCode,
  Shield,
  Star,
  Store,
  Ticket,
  UserCog,
  UserPen,
  Users,
  Users2,
  type LucideIcon, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { SwitchProfileList } from "@/components/ProfileSwitcher";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useRewardTier } from "@/hooks/useRewardTier";
import { useBusinessAccountStats } from "@/hooks/useBusinessAccountStats";
import { resolveMediaUrl } from "@/lib/api/client";
import { takeWelcomeToast } from "@/lib/welcomeToast";
import { SuccessNotice } from "@/components/auth/FormParts";
import { Avatar } from "@/components/detail/Avatar";
import { SectionError } from "@/components/business-profile/parts";
import { TierBadge } from "@/components/rewards/TierBadge";
import { formatNumber } from "@/components/business-profile/format";
import { MenuGroup, ProfileSkeleton, StatTile, type MenuEntry } from "./ProfileParts";

// "Member since March 2026"
function monthYear(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// Small helper so the lists below stay short.
function entry(
  title: string,
  description: string,
  icon: LucideIcon,
  color: string,
  rest: Partial<MenuEntry> = {},
): MenuEntry {
  return { title, description, icon, color, ...rest };
}

// "My Profile" (web version of app/(tabs)/profile/index.tsx and app/user-profile.tsx, which are the same screen in the app).
// Left: who you are (photo, name, member since, stats, tier). Right: the menu. A business account sees the business
// version of the same page, like the app. `pushed` shows a Back button (the app shows one when the page is opened from another page).
export function ProfileView({ pushed = false }: { pushed?: boolean }) {
  const router = useRouter();
  const { user } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const [toast, setToast] = useState<string | null>(null);

  // The edit page may have left a message ("Profile updated successfully!"): show it once, then let it fade.
  // It is read inside the timer so a dev-mode double run can't lose it.
  useEffect(() => {
    let hide: ReturnType<typeof setTimeout> | undefined;
    const show = setTimeout(() => {
      const message = takeWelcomeToast();
      if (!message) return;
      setToast(message);
      hide = setTimeout(() => setToast(null), 3500);
    }, 0);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  const personal = useMyProfile(Boolean(user) && !isBusiness);
  const tierQuery = useRewardTier(Boolean(user) && !isBusiness);
  const biz = useBusinessAccountStats(Boolean(user) && isBusiness);

  if (!user) return <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 md:px-6 md:py-8"><ProfileSkeleton /></main>;

  const avatar = resolveMediaUrl(user.avatar_url);
  const tier = tierQuery.tier;
  const memberSince = isBusiness
    ? biz.since
      ? `Business since ${monthYear(biz.since)}`
      : ""
    : personal.profile
      ? `Member since ${monthYear(personal.profile.created_at)}`
      : "";

  // The numbers row.
  const stats = isBusiness
    ? [
        { label: "Subscribers", value: formatNumber(biz.summary?.subscriber_count ?? 0), icon: <Users size={18} />, color: "#3B82F6" },
        { label: "Posts", value: formatNumber(biz.summary?.post_count ?? 0), icon: <FileText size={18} />, color: "#00B246" },
        { label: "Redemptions", value: formatNumber(biz.summary?.total_redemption_count ?? 0), icon: <Gift size={18} />, color: "#22C55E" },
      ]
    : [
        { label: "Total Points", value: (tier?.netBalance ?? 0).toLocaleString(), icon: <Star size={18} />, color: "#E0A52E" },
        { label: "Subscribed", value: (personal.profile?.subscribed_count ?? 0).toLocaleString(), icon: <Store size={18} />, color: "#0D9488" },
        { label: "Redeemed", value: (personal.profile?.redeemed_count ?? 0).toLocaleString(), icon: <Gift size={18} />, color: "#EC4899" },
        { label: "Badge", value: tier?.tier ? tier.tier.tier_name : "—", icon: <Shield size={18} />, color: "#6B6B6B" },
      ];

  // Settings list: the same entries and order as the app. Pages the website does not have yet are "Coming soon".
  const settings: MenuEntry[] = isBusiness
    ? [
        entry("Edit Business Profile", "Update your business info in one place", UserPen, "#1A5C35", { href: "/edit-business" }),
        entry("Analytics & Reports", "View performance and customer insights", BarChart3, "#EC4899", { href: "/business/analytics" }),
        entry("Reward Configuration", "Set up tiers, rewards and points", Gift, "#1A5C35", { href: "/business/rewards/configuration" }),
        entry("Scan Customer Coupon", "Redeem customer rewards in-store", QrCode, "#10B981", { href: "/scan-coupon" }),
        entry("Plan & Billing", "View and change your subscription plan", CreditCard, "#22C55E", { href: "/billing" }),
        entry("Messages", "Your conversations with customers", MessageSquare, "#1A5C35", { href: "/messages" }),
        entry("Privacy & Security", "Manage your data & account safety", Shield, "#0D9488", { href: "/settings/privacy-security" }),
        entry("Help & Support", "FAQs, contact us, report a problem", CircleHelp, "#3B82F6", { href: "/help-support" }),
      ]
    : [
        entry("Bookmarks", "Favourites, offers & events", Bookmark, "#1A5C35", { href: "/saved" }),
        entry("My Subscriptions", "Manage businesses you follow", Store, "#1A5C35", { href: "/subscribed-businesses" }),
        entry("Trusted Friends", "Friends you've brought into TouchPoint", Users2, "#00B246", { href: "/my-referrals" }),
        entry("Create Business Profile", "Register your business on TouchPoint", Briefcase, "#3B82F6", { href: "/create-business-profile" }),
        entry("Edit Profile", "Update your personal details", UserPen, "#1A5C35", { href: "/my-profile" }),
        entry("Messages", "Your conversations with businesses", MessageSquare, "#1A5C35", { href: "/messages" }),
        entry("Privacy & Security", "Manage your data & account safety", Shield, "#0D9488", { href: "/settings/privacy-security" }),
        entry("Help & Support", "FAQs, contact us, report a problem", CircleHelp, "#3B82F6", { href: "/help-support" }),
      ];
  // Web-only shortcuts to pages that already exist.
  const shortcuts: MenuEntry[] = [
    ...(isBusiness
      ? [entry("Dashboard", "Your business at a glance", LayoutDashboard, "#1A5C35", { href: "/dashboard" }), entry("Invite Customers", "Invite people to subscribe to your business", UserPlus, "#00B246", { href: "/invite-customers" }), entry("My QR Code", "Let customers scan to subscribe", QrCode, "#1A5C35", { href: "/business-qr/me" })]
      : [
          entry("My Rewards", "Points, tiers and rewards", Gift, "#E0A52E", { href: "/rewards" }),
          entry("My Coupons", "Coupons you have redeemed", Ticket, "#EC4899", { href: "/rewards/coupons" }),
        ]),
    entry("Notifications", "Updates from businesses you follow", Bell, "#3B82F6", { href: "/notifications" }),
    entry("Explore Businesses", "Find businesses to follow", Compass, "#00B246", { href: "/businesses" }),
    entry("Privacy Policy", "How we handle your data", Shield, "#0D9488", { href: "/privacy-policy" }),
    entry("Terms & Conditions", "The rules of using TouchPoint", FileText, "#6B6B6B", { href: "/terms-conditions" }),
  ];

  const loadError = isBusiness ? biz.error : personal.error;
  const retry = isBusiness ? biz.retry : personal.retry;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <SuccessNotice message={toast} />
      <div className="flex items-center gap-3">
        {pushed ? (
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/profile"))}
            aria-label="Go back"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <ArrowLeft size={22} aria-hidden />
          </button>
        ) : null}
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">My Profile</h1>
      </div>

      {loadError ? <SectionError message={loadError} onRetry={retry} /> : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_1fr]">
        {/* Who you are */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <section className="flex flex-col items-center rounded-[20px] bg-white p-6 text-center shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
            <span className="rounded-full p-1 shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
              <Avatar name={user.display_name} url={avatar} size={96} />
            </span>
            <h2 className="mt-4 max-w-full [overflow-wrap:anywhere] text-[22px] leading-7 font-bold">{user.display_name}</h2>
            {user.email ? <p className="mt-1 max-w-full break-all text-[14px] text-muted-foreground">{user.email}</p> : null}
            {memberSince ? (
              <span
                className={`mt-3 rounded-full px-3.5 py-1 text-[12px] font-semibold ${
                  isBusiness ? "bg-[#E0F2FE] text-[#0369A1]" : "bg-light-green text-brand-dark"
                }`}
              >
                {memberSince}
              </span>
            ) : null}
            {/* Personal <-> business: real pills when the account has both profiles, otherwise a plain label. */}
            <SwitchProfileList layout="pills" />
            {(user.profiles?.length ?? 0) < 2 ? (
              <span className="mt-3 flex min-h-11 items-center gap-2 rounded-full border border-[#C6E8D4] bg-[#F0FBF4] px-4 text-[13px] font-semibold text-brand-dark">
                <UserCog size={16} aria-hidden />
                {isBusiness ? "Business Profile" : "Personal Profile"}
              </span>
            ) : null}
            {!isBusiness ? (
              <Link
                href="/my-profile"
                className="mt-4 flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <UserPen size={16} aria-hidden />
                Edit profile
              </Link>
            ) : null}
          </section>

          {(isBusiness ? biz.isLoading : personal.isLoading && tierQuery.isLoading) ? (
            <div role="status" aria-label="Loading your numbers" className="grid animate-pulse grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-[104px] rounded-[14px] bg-input-fill" />
              ))}
            </div>
          ) : (
            <div className={`grid gap-3 ${isBusiness ? "grid-cols-3" : "grid-cols-2"}`}>
              {stats.map((s) => (
                <StatTile key={s.label} {...s} />
              ))}
            </div>
          )}
          {!isBusiness && tierQuery.error ? <SectionError message={tierQuery.error} onRetry={tierQuery.retry} /> : null}

          {!isBusiness && tier?.tier ? (
            <Link
              href="/rewards"
              className="flex cursor-pointer flex-col items-center gap-2.5 rounded-[20px] bg-white p-5 text-center shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline outline-none transition hover:ring-primary/40 focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              <TierBadge tierName={tier.tier.tier_name} size="large" showLabel />
              <span className="text-[12px] font-semibold text-muted-foreground">
                {tier.nextTier
                  ? `${tier.pointsToNextTier} pts to ${tier.nextTier.tier_name} · See all tiers`
                  : "Top tier reached · See all tiers"}
              </span>
            </Link>
          ) : null}
        </div>

        {/* The menu */}
        <div className="flex min-w-0 flex-col gap-6">
          <MenuGroup title="Settings" entries={settings} />
          <MenuGroup title="Shortcuts" entries={shortcuts} />
        </div>
      </div>
    </main>
  );
}
