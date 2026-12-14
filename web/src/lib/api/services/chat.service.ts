import { apiClient, resolveMediaUrl } from "../client";

// "business" = customer <-> business, "friend" = customer <-> friend.
export type ConversationType = "business" | "friend";

export interface Conversation {
  id: string;
  other_profile_id: string;
  other_name: string;
  other_avatar_url: string | null;
  last_message_body: string | null;
  last_message_at: string | null;
  last_message_sender_id: string | null;
  unread_count: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_profile_id: string;
  body: string;
  created_at: string;
}

export interface ChatFriend {
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
}

// Who is on the other side of a conversation that was just opened.
export interface OpenedConversation {
  id: string;
  other_name: string | null;
  other_avatar_url: string | null;
}

// My conversations of one type, with last message and unread count.
export async function fetchConversations(type: ConversationType): Promise<Conversation[]> {
  const result = await apiClient.get<{ conversations: Conversation[] }>("/conversations", { query: { type } });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your conversations");
  return result.data.conversations.map((c) => ({
    ...c,
    unread_count: Number(c.unread_count) || 0,
    other_avatar_url: resolveMediaUrl(c.other_avatar_url),
  }));
}

// Everyone I am allowed to chat with as a friend.
export async function fetchChatFriends(): Promise<ChatFriend[]> {
  const result = await apiClient.get<{ friends: ChatFriend[] }>("/conversations/friends");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your friends");
  return result.data.friends.map((f) => ({ ...f, avatar_url: resolveMediaUrl(f.avatar_url) }));
}

// Gets the conversation with this person or business, creating it the first time.
export async function openConversation(targetProfileId: string, type: ConversationType): Promise<OpenedConversation> {
  const result = await apiClient.post<{ conversation: OpenedConversation }>("/conversations", { targetProfileId, type });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not open this chat");
  const c = result.data.conversation;
  return { ...c, other_avatar_url: resolveMediaUrl(c.other_avatar_url) };
}

// The whole message history, oldest first.
export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const result = await apiClient.get<{ messages: ChatMessage[] }>(`/conversations/${conversationId}/messages`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load the messages");
  return result.data.messages;
}

// Used when the live connection is down (the backend still delivers it live to the other person).
export async function postMessage(conversationId: string, body: string): Promise<ChatMessage> {
  const result = await apiClient.post<{ message: ChatMessage }>(`/conversations/${conversationId}/messages`, { body });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not send the message");
  return result.data.message;
}

// Marks everything in the conversation as read.
export async function markConversationRead(conversationId: string): Promise<void> {
  const result = await apiClient.post(`/conversations/${conversationId}/read`);
  if (!result.success) throw new Error(result.error ?? "Could not mark as read");
}
