"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Compass, Gift, Home, LayoutDashboard, LogOut, Menu, MessageSquare, Settings, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadMessagesCount } from "@/hooks/useConversations";
import { useUnreadNotificationCount } from "@/hooks/useUnreadNotificationCount";
import { resolveMediaUrl } from "@/lib/api/client";
import { markDeliberateSignOut } from "@/components/RequireAuth";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  // Other page prefixes that belong to this link (so it stays highlighted on them).
  alsoActiveOn?: string[];
  // Left out of the top bar between 768px and 1023px (too tight there); the avatar opens the page instead.
  hideOnTablet?: boolean;
}

// The Profile tab, shown as "Settings" (it also covers the edit page and other people's profiles). Between 768px and 1023px it has no text link; the avatar opens it.
const PROFILE_ITEM: NavItem = {
  href: "/profile",
  label: "Settings",
  icon: Settings,
  alsoActiveOn: ["/user-profile", "/my-profile", "/public-profile"],
  hideOnTablet: true,
};

// Only pages that exist on the website today. The app's other tabs (Rewards, Chat, Profile,
// Content, Analytics, Members) get a link here when their page is ported.
function navItemsFor(isBusiness: boolean): NavItem[] {
  return [
    { href: isBusiness ? "/dashboard" : "/feed", label: isBusiness ? "Dashboard" : "Home", icon: isBusiness ? LayoutDashboard : Home },
    {
      href: "/businesses",
      label: "Explore",
      icon: Compass,
      alsoActiveOn: ["/business-profile", "/offers", "/events", "/posts"],
    },
    // Customers only: a business account has Analytics on this tab in the app (not on the web yet).
    ...(isBusiness
      ? []
      : [
          { href: "/rewards", label: "Rewards", icon: Gift, alsoActiveOn: ["/coupon"] },
          PROFILE_ITEM,
        ]),
  ];
}

// True when the current page is this link's page (or a page that belongs under it).
function isActive(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.alsoActiveOn ?? [])].some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

// Top bar for every signed-in page: logo, the main links, and the account (name + Sign out).
// On phones the links fold into a menu opened with the burger button.
export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  // The page the menu was opened on: moving to another page closes it by itself.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const menuOpen = menuOpenOn === pathname;
  const unread = useUnreadNotificationCount();
  const unreadMessages = useUnreadMessagesCount();

  const items = navItemsFor(user?.profile_type === "business");
  const homeHref = items[0].href;
  const avatar = resolveMediaUrl(user?.avatar_url);

  // Escape closes the phone menu.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpenOn(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Signs out, then goes to the sign-in page (a plain one, so the next person is not sent back here).
  async function handleSignOut() {
    setSigningOut(true);
    markDeliberateSignOut();
    try {
      await signOut();
    } finally {
      router.replace("/sign-in");
    }
  }

  const linkBase =
    "flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex items-center gap-2 md:gap-6">
          <Link
            href={homeHref}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Image
              src="/images/touchpoints-logo.png"
              alt="TouchPoints"
              width={72}
              height={72}
              className="size-9 rounded-[10px]"
            />
            <span className="text-lg font-bold text-brand-dark">TouchPoints</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`${linkBase} ${item.hideOnTablet ? "max-lg:hidden" : ""} ${
                    active ? "bg-light-green text-brand-dark" : "text-foreground hover:bg-light-green hover:text-brand-dark"
                  }`}
                >
                  <item.icon className="size-[18px]" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right side: chat and notification buttons (all sizes), then the account (tablet and up) and the burger (phones). */}
        <div className="flex items-center gap-1 md:gap-3">
          <Link
            href="/messages"
            aria-label={unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : "Messages"}
            aria-current={pathname === "/messages" ? "page" : undefined}
            className={`relative flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary ${
              pathname === "/messages" ? "bg-light-green" : ""
            }`}
          >
            <MessageSquare className="size-[22px]" aria-hidden />
            {unreadMessages > 0 ? (
              <span
                aria-hidden
                className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
              >
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            ) : null}
          </Link>
          <Link
            href="/notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            aria-current={pathname === "/notifications" ? "page" : undefined}
            className={`relative flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary ${
              pathname === "/notifications" ? "bg-light-green" : ""
            }`}
          >
            <Bell className="size-[22px]" aria-hidden />
            {unread > 0 ? (
              <span
                aria-hidden
                className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
              >
                {unread > 99 ? "99+" : unread}
              </span>
            ) : null}
          </Link>

        {/* Account: name and Sign out (desktop and tablet). */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <Link
              href="/profile"
              aria-label="Settings"
              aria-current={isActive(pathname, PROFILE_ITEM) ? "page" : undefined}
              title={user.display_name}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element -- backend-hosted image, host not configured for next/image yet
                <img src={avatar} alt="" className="size-9 rounded-full object-cover" />
              ) : (
                <span
                  aria-hidden
                  className="flex size-9 items-center justify-center rounded-full bg-light-green text-[15px] font-bold text-brand-dark"
                >
                  {user.display_name.trim().charAt(0).toUpperCase() || "?"}
                </span>
              )}
              <span className="hidden max-w-[160px] truncate text-[14px] font-semibold text-foreground xl:inline">
                {user.display_name}
              </span>
            </Link>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-brand-dark/40 px-4 text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="size-[18px]" aria-hidden />
            <span className="max-lg:sr-only">Sign out</span>
          </button>
        </div>

        {/* Burger button (phones). */}
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="app-menu"
          onClick={() => setMenuOpenOn(menuOpen ? null : pathname)}
          className="flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary md:hidden"
        >
          {menuOpen ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
        </div>
      </div>

      {/* Phone menu. */}
      {menuOpen ? (
        <div id="app-menu" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-hairline bg-white md:hidden">
          <nav aria-label="Main" className="mx-auto flex w-full max-w-[1200px] flex-col gap-1 px-4 py-3">
            {items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`${linkBase} ${active ? "bg-light-green text-brand-dark" : "text-foreground hover:bg-light-green"}`}
                >
                  <item.icon className="size-5" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 flex flex-col gap-2 border-t border-hairline pt-3">
              {user ? (
                <p className="truncate px-4 text-[14px] text-muted-foreground">
                  Signed in as <span className="font-semibold text-foreground">{user.display_name}</span>
                </p>
              ) : null}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className={`${linkBase} w-full text-left text-brand-dark hover:bg-light-green disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <LogOut className="size-5" aria-hidden />
                Sign out
              </button>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
