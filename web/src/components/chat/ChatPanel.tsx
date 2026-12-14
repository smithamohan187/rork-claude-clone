"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useConversation } from "@/hooks/useConversation";
import { Avatar } from "@/components/detail/Avatar";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import type { ConversationType } from "@/lib/api/services/chat.service";
import type { ChatRow } from "@/hooks/useChatList";

// "3:45 PM"
function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// "Today", "Yesterday" or "05 Mar 2026".
function dayLabel(iso: string): string {
  const day = new Date(iso).toDateString();
  const now = new Date();
  if (day === now.toDateString()) return "Today";
  now.setDate(now.getDate() - 1);
  if (day === now.toDateString()) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

// The message text, with web addresses turned into links.
function MessageText({ body, mine }: { body: string; mine: boolean }) {
  return (
    <p className="whitespace-pre-wrap text-[15px] leading-[21px] [overflow-wrap:anywhere]">
      {body.split(/(https?:\/\/\S+)/g).map((part, i) =>
        i % 2 === 1 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={`underline ${mine ? "text-white" : "text-brand-dark"}`}>
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

// The open conversation: who it is with, the messages, and the box to write in
// (web version of app/chat-detail/[id].tsx).
export function ChatPanel({
  profileId,
  type,
  row,
  listReady,
}: {
  profileId: string;
  type: ConversationType;
  row: ChatRow | null;
  listReady: boolean;
}) {
  const { user } = useAuth();
  const chat = useConversation(profileId, type, row?.conversationId ?? null, listReady);
  const [text, setText] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const name = row?.name ?? chat.otherName ?? "Chat";
  const avatarUrl = row?.avatarUrl ?? chat.otherAvatarUrl;

  // Keep the newest message in view (scrolls the message box only, not the page).
  useEffect(() => {
    const box = scroller.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [chat.messages.length]);

  async function submit() {
    const body = text.trim();
    if (!body || !chat.conversationId) return;
    setText("");
    // Put the text back if it could not be sent.
    if (!(await chat.send(body))) setText((current) => current || body);
  }

  return (
    <section aria-label={`Chat with ${name}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-hairline px-3 py-3 md:px-5">
        <Link
          href="/messages"
          aria-label="Back to all messages"
          className="flex size-11 items-center justify-center rounded-full text-brand-dark outline-none hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary md:hidden"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <Avatar key={avatarUrl ?? name} name={name} url={avatarUrl} size={40} />
        <h2 className="truncate text-[17px] font-bold text-foreground">{name}</h2>
      </header>

      <div ref={scroller} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-input-fill/40 px-3 py-4 md:px-5">
        {chat.errorMessage ? (
          <SectionError message={chat.errorMessage} onRetry={chat.retry} />
        ) : chat.isLoading ? (
          <SectionLoading label="Loading messages" />
        ) : chat.messages.length === 0 ? (
          <p className="m-auto text-[14px] text-muted-foreground">No messages yet. Say hello!</p>
        ) : (
          chat.messages.map((m, i) => {
            const mine = m.sender_profile_id === user?.profile_id;
            const label = dayLabel(m.created_at);
            return (
              <div key={m.id} className="flex flex-col gap-2">
                {i === 0 || dayLabel(chat.messages[i - 1].created_at) !== label ? (
                  <p className="self-center rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-muted-foreground ring-1 ring-hairline">
                    {label}
                  </p>
                ) : null}
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 md:max-w-[70%] ${
                    mine ? "self-end rounded-br-md bg-brand-dark text-white" : "self-start rounded-bl-md bg-white text-foreground ring-1 ring-hairline"
                  }`}
                >
                  <MessageText body={m.body} mine={mine} />
                  <p className={`mt-0.5 text-right text-[11px] ${mine ? "text-white/70" : "text-muted-foreground"}`}>{m.sending ? "Sending…" : clock(m.created_at)}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="border-t border-hairline px-3 py-3 md:px-5"
      >
        {chat.sendError ? (
          <p role="alert" className="mb-2 rounded-xl bg-error-tint px-3 py-2 text-[13px] text-destructive">
            {chat.sendError}
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Message"
            placeholder="Type a message…"
            rows={1}
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            // Enter sends, Shift+Enter starts a new line.
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            className="field-sizing-content max-h-32 min-h-11 flex-1 resize-none rounded-[22px] bg-input-fill px-4 py-2.5 text-[15px] outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!text.trim() || !chat.conversationId}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-dark text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="size-5" aria-hidden />
          </button>
        </div>
      </form>
    </section>
  );
}
