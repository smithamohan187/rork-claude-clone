"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { cancelEvent, deleteEvent, fetchMyEvents } from "@/lib/api/services/events.service";
import { toPlainMessage } from "@/lib/errors";

export type EventFilter = "upcoming" | "past" | "cancelled";

// The owner's events (Upcoming / Past / Cancelled) with cancel and delete (web version of hooks/useEvents.ts).
export function useMyEvents(filter: EventFilter) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const enabled = Boolean(user) && user?.profile_type === "business";

  const query = useQuery({ queryKey: ["business-content", "events", viewer, filter], queryFn: () => fetchMyEvents(filter), enabled, staleTime: 0 });

  async function refreshEverywhere() {
    for (const key of ["business-content", "business-summary", "business-events", "event", "feed"]) {
      await queryClient.invalidateQueries({ queryKey: [key] });
    }
  }
  const cancel = useMutation({ mutationFn: (id: string) => cancelEvent(id), onSuccess: refreshEverywhere });
  const remove = useMutation({ mutationFn: (id: string) => deleteEvent(id), onSuccess: refreshEverywhere });

  return {
    events: query.data ?? [],
    isLoading: !enabled || query.isPending,
    error: query.isError ? toPlainMessage(query.error, "Could not load your events.") : null,
    retry: () => query.refetch(),
    cancel: (id: string) => cancel.mutateAsync(id),
    remove: (id: string) => remove.mutateAsync(id),
    busyId: cancel.isPending ? cancel.variables : remove.isPending ? remove.variables : undefined,
  };
}
