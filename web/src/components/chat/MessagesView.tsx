"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import { useChatList, type ChatRow } from "@/hooks/useChatList";
import { Avatar } from "@/components/detail/Avatar";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";
import type { ConversationType } from "@/lib/api/services/chat.service";
import { ChatPanel } from "./ChatPanel";

// The address of one chat.
export function chatHref(profileId: string, type: ConversationType): string {
  return `/messages?type=${type}&to=${encodeURIComponent(profileId)}`;
}

// "Just now", "5m", "3h", "2d" or "Mar 5".
function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// One line of the list.
function Row({ row, active }: { row: ChatRow; active: boolean }) {
  return (
    <li>
      <Link
        href={chatHref(row.profileId, row.type)}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 px-4 py-3 outline-none transition focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/40 ${
          active ? "bg-light-green" : "hover:bg-light-green/50"
        }`}
      >
        <Avatar name={row.name} url={row.avatarUrl} size={44} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-bold text-foreground">{row.name}</span>
            {row.lastAt ? <span className="shrink-0 text-[12px] text-muted-foreground">{ago(row.lastAt)}</span> : null}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className={`truncate text-[13px] ${row.unread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
              {row.preview ? `${row.sentByMe ? "You: " : ""}${row.preview}` : "Start chatting"}
            </span>
            {row.unread ? (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                {row.unread > 99 ? "99+" : row.unread}
                <span className="sr-only"> unread</span>
              </span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}

// Messages: the conversation list on the left and the open chat on the right. Phones show one at a
// time. The open chat is kept in the address (?type=...&to=...), so Back and links work.
export function MessagesView() {
  const params = useSearchParams();
  const to = params.get("to");
  const type: ConversationType = params.get("type") === "friend" ? "friend" : "business";
  const list = useChatList();

  const [chosenTab, setChosenTab] = useState<ConversationType | null>(null);
  const [search, setSearch] = useState("");
  const tab: ConversationType = list.isBusiness ? "business" : (chosenTab ?? (to ? type : "business"));

  const rows = list[tab];
  const q = search.trim().toLowerCase();
  const shown = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  const openRow = to ? (list[type].find((r) => r.profileId === to) ?? null) : null;

  const tabs: { key: ConversationType; label: string; unread: number }[] = [
    { key: "business", label: "Businesses", unread: list.business.reduce((s, r) => s + r.unread, 0) },
    { key: "friend", label: "Friends", unread: list.friend.reduce((s, r) => s + r.unread, 0) },
  ];

  let body;
  if (list.errorMessage) body = <div className="p-4"><SectionError message={list.errorMessage} onRetry={list.retry} /></div>;
  else if (list.isLoading) body = <SectionLoading label="Loading your messages" />;
  else if (shown.length === 0) {
    const empty = q
      ? { title: "No matches", hint: "Try a different name." }
      : list.isBusiness
        ? { title: "No members yet", hint: "Customers who subscribe to your business appear here." }
        : tab === "friend"
          ? { title: "No friends yet", hint: "Invite friends to TouchPoint to chat with them." }
          : { title: "No businesses yet", hint: "Subscribe to a business to message it." };
    body = <div className="p-4"><EmptyBox icon={<MessageSquare size={36} className="text-brand-dark" aria-hidden />} {...empty} /></div>;
  } else {
    body = (
      <ul className="divide-y divide-hairline">
        {shown.map((r) => <Row key={r.profileId} row={r} active={r.profileId === to && r.type === type} />)}
      </ul>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] md:px-6 md:py-6">
      <div className="flex h-[calc(100dvh-4rem)] min-h-[420px] overflow-hidden bg-white md:h-[calc(100dvh-7rem)] md:rounded-[20px] md:shadow-[0_2px_8px_rgba(0,0,0,0.08)] md:ring-1 md:ring-hairline">
        <aside className={`${to ? "hidden md:flex" : "flex"} w-full flex-col border-hairline md:w-[320px] md:shrink-0 md:border-r lg:w-[360px]`}>
          <div className="flex flex-col gap-3 border-b border-hairline p-4">
            <h1 className="text-[22px] font-bold text-foreground">Messages</h1>
            {!list.isBusiness ? (
              <div className="flex gap-2">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    aria-pressed={tab === t.key}
                    onClick={() => setChosenTab(t.key)}
                    className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
                      tab === t.key ? "bg-brand-dark text-white" : "bg-input-fill text-foreground hover:bg-light-green"
                    }`}
                  >
                    {t.label}
                    {t.unread ? <span className="rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">{t.unread}</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
            <label className="flex min-h-11 items-center gap-2 rounded-xl bg-input-fill px-3 focus-within:ring-4 focus-within:ring-primary/40">
              <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name"
                aria-label="Search by name"
                className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
              />
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
        </aside>

        {to ? (
          // The key gives every chat its own message box and draft.
          <ChatPanel key={`${type}:${to}`} profileId={to} type={type} row={openRow} listReady={!list.isLoading} />
        ) : (
          <div className="hidden flex-1 flex-col items-center justify-center gap-3 text-center md:flex">
            <MessageSquare className="size-10 text-brand-dark" strokeWidth={1.5} aria-hidden />
            <p className="text-[15px] text-muted-foreground">Choose a conversation to start chatting.</p>
          </div>
        )}
      </div>
    </main>
  );
}
