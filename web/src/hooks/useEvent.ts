"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchEventById } from "@/lib/api/services/events.service";
import { toPlainMessage } from "@/lib/errors";

// The query key of one event. The like, save and comment hooks use it to update the page.
export function eventQueryKey(viewer: string, id: string) {
  return ["event", viewer, id] as const;
}

// Loads one event for the event page (signed-in visitors only; the page waits for sign-in first).
export function useEvent(id: string) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const query = useQuery({
    queryKey: eventQueryKey(viewer, id),
    queryFn: () => fetchEventById(id),
    retry: false,
  });
  return {
    itemKey: eventQueryKey(viewer, id),
    event: query.data ?? null,
    isLoading: query.isPending,
    errorMessage: query.isError ? toPlainMessage(query.error, "Could not load this event.") : null,
    retry: () => query.refetch(),
  };
}
