"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { isBusinessUnlocked } from "@/hooks/useBusinessDashboard";
import { fetchDashboardSummary } from "@/lib/api/services/businessDashboard.service";
import { fetchMyBusinessMembers, removeMyBusinessMember } from "@/lib/api/services/subscription.service";
import { toPlainMessage } from "@/lib/errors";

// The business's subscribers, each with their chat preview and unread count (web version of hooks/useMyBusinessMembers.ts).
// Like the app, the list is locked until the profile is finished and the trial has started.
export function useMyMembers() {
  const { user, authLoading } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const isBusiness = user?.profile_type === "business";
  const enabled = Boolean(user) && isBusiness;

  const summary = useQuery({ queryKey: ["business-summary", viewer], queryFn: fetchDashboardSummary, enabled, staleTime: 0 });
  const unlocked = isBusinessUnlocked(summary.data ?? null);
  const members = useQuery({ queryKey: ["business-members", viewer], queryFn: fetchMyBusinessMembers, enabled: enabled && unlocked, staleTime: 0 });
  const conversations = useConversations("business");

  const remove = useMutation({
    mutationFn: (profileId: string) => removeMyBusinessMember(profileId),
    // Refreshes run in the background so the page does not wait on them.
    onSuccess: () => {
      for (const key of ["business-members", "business-summary", "conversations"]) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });

  const byProfile = new Map((conversations.data ?? []).map((c) => [c.other_profile_id, c]));

  return {
    authLoading,
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && summary.isPending),
    summaryError: summary.isError ? toPlainMessage(summary.error, "Could not load your business.") : null,
    unlocked,
    membersLoading: unlocked && members.isPending,
    membersError: members.isError ? toPlainMessage(members.error, "Could not load your members.") : null,
    retry: () => {
      void summary.refetch();
      void members.refetch();
    },
    members: (members.data ?? []).map((m) => ({ ...m, preview: byProfile.get(m.profile_id)?.last_message_body ?? null, unread: byProfile.get(m.profile_id)?.unread_count ?? 0 })),
    remove: (profileId: string) => remove.mutateAsync(profileId),
    removingId: remove.isPending ? remove.variables : undefined,
  };
}
