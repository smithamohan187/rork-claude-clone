"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useChatSocket } from "@/contexts/ChatSocketContext";
import {
  fetchMessages,
  markConversationRead,
  openConversation,
  postMessage,
  type ChatMessage,
  type ConversationType,
} from "@/lib/api/services/chat.service";
import { toPlainMessage } from "@/lib/errors";

// A message on screen. `sending` is true until the server has confirmed it.
export type ShownMessage = ChatMessage & { sending?: boolean };

// My own message, shown before the server has answered. `savedId` is filled in once it has.
type PendingMessage = ChatMessage & { savedId?: string };

// Adds a message to the list unless it is already there.
function withMessage(list: ChatMessage[] | undefined, message: ChatMessage): ChatMessage[] {
  const current = list ?? [];
  return current.some((m) => m.id === message.id) ? current : [...current, message];
}

// One open chat (web version of hooks/useConversation.ts in the app): history, live messages, sending
// and read state. `knownId` is the conversation id when the list already has it.
export function useConversation(targetProfileId: string, type: ConversationType, knownId: string | null, listReady: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "nobody";
  const socket = useChatSocket();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [sendError, setSendError] = useState<string | null>(null);

  // First message with this person: ask the server to create the conversation.
  const opened = useQuery({
    queryKey: ["chat-open", viewer, type, targetProfileId],
    queryFn: () => openConversation(targetProfileId, type),
    enabled: Boolean(user) && listReady && !knownId,
    retry: false,
  });
  const conversationId = knownId ?? opened.data?.id ?? null;

  const messages = useQuery({
    queryKey: ["chat-messages", viewer, conversationId],
    queryFn: () => fetchMessages(conversationId as string),
    enabled: Boolean(conversationId),
    staleTime: 0,
  });

  // Tell the server (and the unread badges) that this chat has been seen. Not while the tab is hidden.
  const markRead = useCallback(() => {
    if (!conversationId || document.visibilityState !== "visible") return;
    if (socket?.connected) socket.emit("mark_read", { conversationId });
    else
      markConversationRead(conversationId)
        .then(() => queryClient.invalidateQueries({ queryKey: ["conversations"] }))
        .catch(() => {});
  }, [conversationId, socket, queryClient]);

  useEffect(() => {
    markRead();
    document.addEventListener("visibilitychange", markRead);
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [markRead]);

  // Listen for new messages while this chat is open.
  useEffect(() => {
    if (!socket || !conversationId) return;
    const key = ["chat-messages", viewer, conversationId];
    // Joining has to be repeated after every reconnect; then reload to catch anything missed.
    const join = () =>
      socket.emit("join_conversation", { conversationId }, () => queryClient.invalidateQueries({ queryKey: key }));
    const onMessage = (message: ChatMessage) => {
      if (message.conversation_id !== conversationId) return;
      queryClient.setQueryData<ChatMessage[]>(key, (old) => withMessage(old, message));
      markRead();
    };
    if (socket.connected) join();
    socket.on("connect", join);
    socket.on("new_message", onMessage);
    return () => {
      socket.off("connect", join);
      socket.off("new_message", onMessage);
      if (socket.connected) socket.emit("leave_conversation", { conversationId });
    };
  }, [socket, conversationId, viewer, queryClient, markRead]);

  // Shows the message at once (like the app), then sends it over the live connection, or as a normal
  // request when that is down. Returns false on failure so the page can give the typed text back.
  async function send(body: string): Promise<boolean> {
    if (!conversationId) return false;
    setSendError(null);
    const temp: PendingMessage = {
      id: `pending-${crypto.randomUUID()}`,
      conversation_id: conversationId,
      sender_profile_id: viewer,
      body,
      created_at: new Date().toISOString(),
    };
    setPending((list) => [...list, temp]);
    try {
      let saved: ChatMessage;
      if (socket?.connected) {
        const ack: { success: boolean; message?: ChatMessage; error?: string } = await socket
          .timeout(10000)
          .emitWithAck("send_message", { conversationId, body });
        if (!ack.success || !ack.message) throw new Error(ack.error ?? "Could not send the message");
        saved = ack.message;
      } else {
        saved = await postMessage(conversationId, body);
      }
      queryClient.setQueryData<ChatMessage[]>(["chat-messages", viewer, conversationId], (old) => withMessage(old, saved));
      // The temporary bubble stays until the saved one is in the list, so nothing flickers.
      setPending((list) => list.map((m) => (m.id === temp.id ? { ...m, savedId: saved.id } : m)));
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      return true;
    } catch {
      setPending((list) => list.filter((m) => m.id !== temp.id));
      setSendError("Your message was not sent. Please try again.");
      return false;
    }
  }

  // Confirmed messages, then the ones still on their way.
  const confirmed: ShownMessage[] = messages.data ?? [];
  const onTheirWay = pending.filter((p) => !p.savedId || !confirmed.some((m) => m.id === p.savedId));
  const shown: ShownMessage[] = [...confirmed, ...onTheirWay.map((p) => ({ ...p, sending: !p.savedId }))];

  const failure = opened.error ?? (messages.data ? null : messages.error);

  return {
    conversationId,
    otherName: opened.data?.other_name ?? null,
    otherAvatarUrl: opened.data?.other_avatar_url ?? null,
    messages: shown,
    isLoading: !failure && (!conversationId || messages.isPending),
    errorMessage: failure ? toPlainMessage(failure, "Could not open this chat.") : null,
    retry: () => (conversationId ? messages.refetch() : opened.refetch()),
    send,
    sendError,
  };
}
