"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchUnreadCount } from "@/lib/api/services/notifications.service";

// Number on the header bell. Loaded when the page opens and again when the person comes back to
// the browser tab (no timer running in the background). A failure just hides the number.
export function useUnreadNotificationCount() {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: ["notifications-unread", viewer],
    queryFn: fetchUnreadCount,
    enabled: Boolean(user),
    refetchOnWindowFocus: true,
  });
  return query.data ?? 0;
}
