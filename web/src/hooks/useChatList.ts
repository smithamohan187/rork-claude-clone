"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { fetchChatFriends, type Conversation, type ConversationType } from "@/lib/api/services/chat.service";
import { fetchMyBusinessMembers, fetchSubscribedBusinesses } from "@/lib/api/services/subscription.service";
import { toPlainMessage } from "@/lib/errors";

// One line of the conversation list: someone I have chatted with, or can start chatting with.
export interface ChatRow {
  profileId: string;
  type: ConversationType;
  name: string;
  avatarUrl: string | null;
  conversationId: string | null;
  preview: string | null;
  lastAt: string | null;
  sentByMe: boolean;
  unread: number;
}

type Person = { profileId: string; name: string; avatarUrl: string | null };

// Puts the people I can message together with the chats I already have, newest chat first.
function toRows(type: ConversationType, people: Person[], conversations: Conversation[]): ChatRow[] {
  const byProfile = new Map(conversations.map((c) => [c.other_profile_id, c]));
  const row = (p: Person, c?: Conversation): ChatRow => ({
    ...p,
    type,
    conversationId: c?.id ?? null,
    preview: c?.last_message_body ?? null,
    lastAt: c?.last_message_at ?? null,
    sentByMe: Boolean(c?.last_message_sender_id && c.last_message_sender_id !== c.other_profile_id),
    unread: c?.unread_count ?? 0,
  });
  const rows = people.map((p) => row(p, byProfile.get(p.profileId)));
  // A chat with someone no longer on the list (for example after unsubscribing) must still show.
  const listed = new Set(people.map((p) => p.profileId));
  for (const c of conversations) {
    if (!listed.has(c.other_profile_id) && c.last_message_at) {
      rows.push(row({ profileId: c.other_profile_id, name: c.other_name, avatarUrl: c.other_avatar_url }, c));
    }
  }
  return rows.sort((a, b) => (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
}

// Everything the conversation list needs (web version of app/(tabs)/messages/index.tsx).
// Customers see Businesses and Friends; a business account sees its members.
export function useChatList() {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "nobody";
  const isBusiness = user?.profile_type === "business";

  const businessChats = useConversations("business");
  const friendChats = useConversations("friend");

  const roster = useQuery({
    queryKey: ["chat-roster", viewer, "business"],
    queryFn: async (): Promise<Person[]> =>
      isBusiness
        ? (await fetchMyBusinessMembers()).map((m) => ({ profileId: m.profile_id, name: m.display_name, avatarUrl: m.avatar_url }))
        : (await fetchSubscribedBusinesses()).map((b) => ({ profileId: b.business_profile_id, name: b.name, avatarUrl: b.logo_url })),
    enabled: Boolean(user),
    staleTime: 0,
  });
  const friends = useQuery({
    queryKey: ["chat-roster", viewer, "friend"],
    queryFn: async (): Promise<Person[]> =>
      (await fetchChatFriends()).map((f) => ({ profileId: f.profile_id, name: f.display_name, avatarUrl: f.avatar_url })),
    enabled: Boolean(user) && !isBusiness,
    staleTime: 0,
  });

  const queries = isBusiness ? [roster, businessChats] : [roster, businessChats, friends, friendChats];
  const failed = queries.find((q) => q.isError && !q.data);

  return {
    isBusiness,
    business: toRows("business", roster.data ?? [], businessChats.data ?? []),
    friend: isBusiness ? [] : toRows("friend", friends.data ?? [], friendChats.data ?? []),
    isLoading: !user || queries.some((q) => q.isPending),
    errorMessage: failed ? toPlainMessage(failed.error, "Could not load your messages.") : null,
    retry: () => queries.forEach((q) => q.refetch()),
  };
}
