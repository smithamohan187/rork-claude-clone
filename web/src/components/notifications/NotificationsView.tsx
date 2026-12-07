"use client";

import { useRouter } from "next/navigation";
import {
  Award,
  Building2,
  CalendarDays,
  CheckCheck,
  Gift,
  BellOff,
  MessageSquare,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";
import { useUnreadNotificationCount } from "@/hooks/useUnreadNotificationCount";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import { relativeDate } from "@/components/business-profile/format";
import { notificationHref } from "@/components/notifications/notificationRoutes";
import type { AppNotification, NotificationType } from "@/lib/api/services/notifications.service";

// Icon and colours for each kind of notification (same choices as the app).
const TYPE_CONFIG: Record<NotificationType, { icon: LucideIcon; color: string; bg: string }> = {
  new_offer: { icon: Tag, color: "#B8860B", bg: "#FBF3DC" },
  new_event: { icon: CalendarDays, color: "#1D4ED8", bg: "#E3EBFD" },
  points_earned: { icon: Award, color: "#1A5C35", bg: "#E8F5EE" },
  reward_redeemed: { icon: Gift, color: "#B91C1C", bg: "#FCE8E8" },
  referral_joined: { icon: Users, color: "#7C3AED", bg: "#F0E9FD" },
  offer_referral_subscribed: { icon: Tag, color: "#7C3AED", bg: "#F0E9FD" },
  business_referral_subscribed: { icon: Users, color: "#7C3AED", bg: "#F0E9FD" },
  customer_subscribed: { icon: Users, color: "#7C3AED", bg: "#F0E9FD" },
  new_subscriber: { icon: Users, color: "#7C3AED", bg: "#F0E9FD" },
  invited_business_joined: { icon: Building2, color: "#0D9488", bg: "#F0FDFA" },
  new_message: { icon: MessageSquare, color: "#0D9488", bg: "#F0FDFA" },
};

// True when the notification was created on today's date (for the Today / Earlier groups).
function isToday(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
}

// One row: icon, title, text, time, and a dot when unread. A link-like button when it opens a page.
function NotificationRow({ item, onOpen }: { item: AppNotification; onOpen: (n: AppNotification) => void }) {
  const cfg = TYPE_CONFIG[item.type] ?? { icon: Tag, color: "#1A5C35", bg: "#E8F5EE" };
  const Icon = cfg.icon;
  const opens = notificationHref(item) !== null;
  const clickable = opens || !item.is_read;
  const body = (
    <>
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-[14px]"
        style={{ backgroundColor: cfg.bg }}
      >
        <Icon size={20} color={cfg.color} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={`break-words text-[15px] text-foreground ${item.is_read ? "font-semibold" : "font-bold"}`}>
          {item.title ?? "Notification"}
        </span>
        {item.body ? <span className="break-words text-[14px] text-muted-foreground">{item.body}</span> : null}
        <span className="text-[12px] font-medium text-brand-dark">{relativeDate(item.created_at)}</span>
      </span>
      {!item.is_read ? (
        <span aria-label="Unread" role="img" className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" />
      ) : null}
    </>
  );
  const base = `flex w-full items-start gap-3 rounded-[16px] p-4 text-left shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline ${
    item.is_read ? "border-l-4 border-transparent bg-white" : "border-l-4 border-primary bg-light-green/60"
  }`;
  return clickable ? (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={`${base} cursor-pointer outline-none transition hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary`}
    >
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  );
}

// Grey pulsing rows while the first page loads.
function NotificationsSkeleton() {
  return (
    <div role="status" aria-label="Loading your notifications" className="flex animate-pulse flex-col gap-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3 rounded-[16px] bg-white p-4 ring-1 ring-hairline">
          <div className="size-11 rounded-[14px] bg-input-fill" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-1/2 rounded bg-input-fill" />
            <div className="h-3 w-4/5 rounded bg-input-fill" />
            <div className="h-3 w-16 rounded bg-input-fill" />
          </div>
        </div>
      ))}
    </div>
  );
}

// "Notifications" page (web version of app/(tabs)/feed/notifications.tsx): Today / Earlier groups,
// unread highlighted, tap to mark as read and open the item, "Mark all as read", load more.
export function NotificationsView() {
  const router = useRouter();
  const n = useNotifications();
  const unreadCount = useUnreadNotificationCount();

  // Marks the notification as read, then opens its page (if it has one on the website).
  function open(item: AppNotification) {
    if (!item.is_read) n.markRead(item.id);
    const href = notificationHref(item);
    if (href) router.push(href);
  }

  const today = n.notifications.filter((x) => isToday(x.created_at));
  const earlier = n.notifications.filter((x) => !isToday(x.created_at));
  const groups = [
    { title: "Today", items: today },
    { title: "Earlier", items: earlier },
  ].filter((g) => g.items.length > 0);

  return (
    <main className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">Notifications</h1>
          {unreadCount > 0 ? (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-destructive px-1.5 text-[12px] font-extrabold text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={n.markAllRead}
          disabled={unreadCount === 0 || n.markAllPending}
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-4 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck size={16} aria-hidden />
          Mark all as read
        </button>
      </div>

      {n.actionError ? (
        <p role="alert" className="rounded-xl bg-error-tint p-3 text-[14px] font-medium text-destructive">
          {n.actionError}
        </p>
      ) : null}

      {n.isLoading ? (
        <NotificationsSkeleton />
      ) : n.error ? (
        <SectionError message={n.error} onRetry={n.retry} />
      ) : n.notifications.length === 0 ? (
        <EmptyBox
          icon={<BellOff size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
          title="No notifications yet"
          hint="When you receive offers, rewards, or updates, they'll appear here."
        />
      ) : (
        <>
          {groups.map((g) => (
            <section key={g.title} aria-label={g.title} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <h2 className="text-[13px] font-bold uppercase tracking-[0.8px] text-muted-foreground">{g.title}</h2>
                <span aria-hidden className="h-px flex-1 bg-hairline" />
              </div>
              <ul className="flex flex-col gap-2">
                {g.items.map((item) => (
                  <li key={item.id}>
                    <NotificationRow item={item} onOpen={open} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {n.loadMoreError ? <SectionError message={n.loadMoreError} onRetry={n.loadMore} /> : null}
          {n.hasMore && !n.loadMoreError ? (
            <button
              type="button"
              onClick={n.loadMore}
              disabled={n.loadingMore}
              className="mx-auto min-h-11 cursor-pointer rounded-full border border-brand-dark/40 px-6 text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {n.loadingMore ? "Loading..." : "Load more"}
            </button>
          ) : null}
        </>
      )}
    </main>
  );
}
