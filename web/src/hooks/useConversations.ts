"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { fetchConversations, type ConversationType } from "@/lib/api/services/chat.service";

// My conversations of one type. ChatSocketProvider refreshes this when a message arrives or is read.
export function useConversations(type: ConversationType) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["conversations", user?.profile_id ?? "nobody", type],
    queryFn: () => fetchConversations(type),
    enabled: Boolean(user),
    staleTime: 0,
  });
}

// The number on the header's chat button: unread messages from businesses and friends together.
export function useUnreadMessagesCount(): number {
  const business = useConversations("business");
  const friend = useConversations("friend");
  return [...(business.data ?? []), ...(friend.data ?? [])].reduce((sum, c) => sum + c.unread_count, 0);
}
