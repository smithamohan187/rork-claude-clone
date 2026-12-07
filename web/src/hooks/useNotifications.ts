"use client";

import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_PAGE_SIZE,
  type AppNotification,
} from "@/lib/api/services/notifications.service";
import { toPlainMessage } from "@/lib/errors";

type Pages = InfiniteData<AppNotification[], number>;

// Data and logic for the Notifications page: pages of notifications (newest first), "mark one as
// read" and "mark all as read". Read marks show straight away and are put back if the server says no.
export function useNotifications() {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const listKey = ["notifications", viewer];
  const countKey = ["notifications-unread", viewer];

  const query = useInfiniteQuery({
    queryKey: listKey,
    queryFn: ({ pageParam }) => fetchMyNotifications(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) =>
      last.length === NOTIFICATIONS_PAGE_SIZE ? all.reduce((sum, p) => sum + p.length, 0) : undefined,
    enabled: Boolean(user),
    // Opening the page always shows fresh data.
    staleTime: 0,
    select: (data) => {
      const seen = new Set<string>();
      return data.pages.flat().filter((n) => (seen.has(n.id) ? false : (seen.add(n.id), true)));
    },
  });

  // Flips is_read in the loaded list and moves the bell number; returns the old values for undo.
  function applyRead(ids: "all" | string) {
    const before = queryClient.getQueryData<Pages>(listKey);
    const countBefore = queryClient.getQueryData<number>(countKey);
    queryClient.setQueryData<Pages>(listKey, (old) =>
      old
        ? { ...old, pages: old.pages.map((p) => p.map((n) => (ids === "all" || n.id === ids ? { ...n, is_read: true } : n))) }
        : old,
    );
    if (ids === "all") {
      queryClient.setQueryData<number>(countKey, 0);
    } else {
      const wasUnread = before?.pages.flat().some((n) => n.id === ids && !n.is_read);
      if (wasUnread) queryClient.setQueryData<number>(countKey, (c) => Math.max(0, (c ?? 1) - 1));
    }
    return { before, countBefore };
  }

  function undo(ctx: { before?: Pages; countBefore?: number } | undefined) {
    if (!ctx) return;
    queryClient.setQueryData(listKey, ctx.before);
    queryClient.setQueryData(countKey, ctx.countBefore);
  }

  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id: string) => applyRead(id),
    onError: (_e, _id, ctx) => undo(ctx),
    onSettled: () => queryClient.invalidateQueries({ queryKey: countKey }),
  });

  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => applyRead("all"),
    onError: (_e, _v, ctx) => undo(ctx),
    onSettled: () => queryClient.invalidateQueries({ queryKey: countKey }),
  });

  const notifications = query.data ?? [];
  return {
    notifications,
    unreadLoaded: notifications.filter((n) => !n.is_read).length,
    isLoading: query.isPending,
    error: query.isError ? toPlainMessage(query.error, "Could not load your notifications.") : null,
    retry: () => query.refetch(),
    hasMore: Boolean(query.hasNextPage),
    loadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
    loadMoreError: query.isFetchNextPageError ? toPlainMessage(query.error, "Could not load more.") : null,
    markRead: (id: string) => markOne.mutate(id),
    markAllRead: () => markAll.mutate(),
    markAllPending: markAll.isPending,
    actionError: markOne.isError
      ? toPlainMessage(markOne.error, "Could not mark it as read.")
      : markAll.isError
        ? toPlainMessage(markAll.error, "Could not mark all as read.")
        : null,
  };
}
