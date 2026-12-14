import type { AppNotification, NotificationType } from "@/lib/api/services/notifications.service";

// Where tapping a notification goes on the website. Same choices as the app's routeFor(), but only
// pages that exist on the website today. null means "mark as read and stay here".
export function notificationHref(n: AppNotification): string | null {
  const data = n.data ?? {};
  const businessId = typeof data.business_id === "string" ? data.business_id : undefined;
  const toBusiness = businessId ? `/business-profile/${businessId}` : null;

  switch (n.type as NotificationType) {
    case "new_offer":
    case "offer_referral_subscribed":
      return typeof data.offer_id === "string" ? `/offers/${data.offer_id}` : toBusiness;
    case "new_event":
      return typeof data.event_id === "string" ? `/events/${data.event_id}` : toBusiness;
    case "reward_redeemed":
      // The app opens the coupon.
      return typeof data.coupon_id === "string" ? `/coupon/${data.coupon_id}` : toBusiness;
    case "new_message": {
      const sender = typeof data.sender_profile_id === "string" ? data.sender_profile_id : undefined;
      const type = data.conversation_type === "friend" ? "friend" : "business";
      return sender ? `/messages?type=${type}&to=${encodeURIComponent(sender)}` : "/messages";
    }
    default:
      return toBusiness;
  }
}
