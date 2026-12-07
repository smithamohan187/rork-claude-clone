import { apiClient } from "../client";

// Every kind of notification the backend can send (same list as the app).
export type NotificationType =
  | "new_offer"
  | "new_event"
  | "points_earned"
  | "reward_redeemed"
  | "referral_joined"
  | "customer_subscribed"
  | "invited_business_joined"
  | "new_message"
  | "offer_referral_subscribed"
  | "business_referral_subscribed"
  | "new_subscriber";

export interface AppNotification {
  id: string;
  profile_id: string;
  type: NotificationType;
  title: string | null;
  body: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

// How many notifications one page asks for (the backend default is also 20).
export const NOTIFICATIONS_PAGE_SIZE = 20;

// One page of my notifications, newest first (GET /notifications/mine).
export async function fetchMyNotifications(offset = 0): Promise<AppNotification[]> {
  const result = await apiClient.get<{ notifications: AppNotification[] }>("/notifications/mine", {
    query: { limit: NOTIFICATIONS_PAGE_SIZE, offset },
  });
  if (!result.success) throw new Error(result.error ?? "Could not load your notifications");
  return result.data?.notifications ?? [];
}

// How many notifications I have not read yet (GET /notifications/mine/unread-count).
export async function fetchUnreadCount(): Promise<number> {
  const result = await apiClient.get<{ count: number }>("/notifications/mine/unread-count");
  if (!result.success) throw new Error(result.error ?? "Could not load the unread count");
  return Number(result.data?.count) || 0;
}

// Marks one notification as read (PATCH /notifications/:id/read).
export async function markNotificationRead(id: string): Promise<void> {
  const result = await apiClient.patch(`/notifications/${id}/read`, {});
  if (!result.success) throw new Error(result.error ?? "Could not mark the notification as read");
}

// Marks all of my notifications as read (PATCH /notifications/mine/read-all).
export async function markAllNotificationsRead(): Promise<void> {
  const result = await apiClient.patch("/notifications/mine/read-all", {});
  if (!result.success) throw new Error(result.error ?? "Could not mark all notifications as read");
}
