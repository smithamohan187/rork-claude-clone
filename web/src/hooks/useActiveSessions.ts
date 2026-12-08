"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { markDeliberateSignOut } from "@/components/RequireAuth";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { refreshAccessToken } from "@/lib/api/client";
import { fetchSessions, revokeSession, type AuthSession } from "@/lib/api/services/account.service";
import { toPlainMessage } from "@/lib/errors";

// How long ago, in the app's words ("Active now", "5 mins ago", "2 hrs ago", "3 days ago").
export function timeAgo(dateStr: string): string {
  const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (mins < 1) return "Active now";
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

// All the logic of the Active Sessions page: the list, signing one device out, and what happens
// when the device that gets signed out is this very browser.
export function useActiveSessions() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { signOut } = useAuth();
  const toast = useToast();
  const [target, setTarget] = useState<AuthSession | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({ queryKey: ["auth-sessions"], queryFn: fetchSessions });
  const sessions = query.data ?? [];
  // The website's sign-in cookie is not readable by the page, so the server may not say which row is this
  // browser. When no row is marked, we cannot tell, and treat every row as possibly "this browser".
  const currentKnown = sessions.some((s) => s.isCurrent);

  // Signs this browser out and goes to the sign-in page (same steps as the header's Log out).
  async function leaveSignedOut() {
    markDeliberateSignOut();
    try {
      await signOut();
    } finally {
      router.replace("/sign-in");
    }
  }

  const revoke = useMutation({
    mutationFn: async (session: AuthSession) => {
      await revokeSession(session.id);
      // If this browser's own session was the one revoked, its login can no longer be renewed.
      // Asking for a new access token tells us straight away (and keeps a still-valid login alive).
      const wasThisBrowser = currentKnown ? session.isCurrent : !(await refreshAccessToken()).success;
      return { session, wasThisBrowser };
    },
    onSuccess: async ({ session, wasThisBrowser }) => {
      setTarget(null);
      if (wasThisBrowser) {
        await leaveSignedOut();
        return;
      }
      // The list is read again: renewing a login gives it a new id.
      queryClient.setQueryData<AuthSession[]>(["auth-sessions"], (old) => (old ?? []).filter((s) => s.id !== session.id));
      await queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast.show("Device signed out.");
    },
    onError: (err) => setActionError(toPlainMessage(err, "Failed to sign out device")),
  });

  return {
    sessions,
    currentKnown,
    isLoading: query.isPending,
    error: query.isError ? toPlainMessage(query.error, "Could not load your sessions.") : null,
    retry: () => query.refetch(),
    target,
    actionError,
    isRevoking: revoke.isPending,
    toastMessage: toast.message,
    // Opens the "Sign Out Device" question for one session.
    ask: (session: AuthSession) => {
      setActionError(null);
      setTarget(session);
    },
    closeAsk: () => {
      if (!revoke.isPending) setTarget(null);
    },
    confirm: () => {
      if (target) revoke.mutate(target);
    },
  };
}
