"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, MessageCircle, Trash2, Users } from "lucide-react";
import { useMyMembers } from "@/hooks/useMyMembers";
import { useToast } from "@/hooks/useToast";
import { toPlainMessage } from "@/lib/errors";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";

const LOCK_MESSAGE = "Complete your business profile and start your Stripe trial to unlock this.";

function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}
function joined(iso?: string): string | null {
  return iso ? `Joined ${new Date(iso).toLocaleString(undefined, { month: "short", year: "numeric" })}` : null;
}

// "Members" (web version of app/business-members.tsx): the business's subscribers, with a chat button and Remove.
export function MembersView() {
  const router = useRouter();
  const m = useMyMembers();
  const toast = useToast();
  const [pending, setPending] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Customers have no members.
  useEffect(() => {
    if (!m.authLoading && !m.isLoading && !m.isBusiness) router.replace("/feed");
  }, [m.authLoading, m.isLoading, m.isBusiness, router]);

  async function confirmRemove() {
    if (!pending) return;
    const target = pending;
    setError(null);
    setPending(null);
    try {
      await m.remove(target.id);
      toast.show(`${target.name} removed`);
    } catch (err) {
      setError(toPlainMessage(err, "Could not remove this member."));
    }
  }

  let body;
  if (m.summaryError) body = <SectionError message={m.summaryError} onRetry={m.retry} />;
  else if (m.isLoading || !m.isBusiness) body = <SectionLoading label="Loading your members" />;
  else if (!m.unlocked) body = <EmptyBox icon={<Lock size={40} className="text-brand-dark" aria-hidden />} title="Members locked" hint={LOCK_MESSAGE} />;
  else if (m.membersError) body = <SectionError message={m.membersError} onRetry={m.retry} />;
  else if (m.membersLoading) body = <SectionLoading label="Loading your members" />;
  else if (m.members.length === 0) body = <EmptyBox icon={<Users size={40} className="text-brand-dark" aria-hidden />} title="No members yet" hint="Subscribers will appear here once they join." />;
  else {
    body = (
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {m.members.map((mem) => (
          <li key={mem.profile_id} className="flex flex-col rounded-[20px] bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
            <Link href={`/public-profile?profileId=${encodeURIComponent(mem.profile_id)}`} className="flex flex-col items-center gap-0.5 rounded-xl p-1 text-center outline-none hover:bg-light-green/40 focus-visible:ring-4 focus-visible:ring-primary/40">
              <span className="mb-2 flex size-14 items-center justify-center overflow-hidden rounded-full bg-light-green text-[17px] font-bold text-brand-dark">
                {mem.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture
                  <img src={mem.avatar_url} alt="" className="size-full object-cover" />
                ) : (
                  initials(mem.display_name)
                )}
              </span>
              <span className="w-full truncate text-[16px] font-bold">{mem.display_name}</span>
              {mem.city ? <span className="w-full truncate text-[13px] text-muted-foreground">{mem.city}</span> : null}
              <span className="mt-1 text-[14px] font-semibold text-brand-dark">{(mem.current_balance ?? 0).toLocaleString()} pts</span>
              {joined(mem.subscribed_at) ? <span className="text-[12px] text-muted-foreground">{joined(mem.subscribed_at)}</span> : null}
            </Link>
            <p className="mt-3 truncate text-center text-[13px] text-muted-foreground">{mem.preview ?? "No messages yet"}</p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Link href={`/messages?type=business&to=${encodeURIComponent(mem.profile_id)}`} aria-label={`Message ${mem.display_name}${mem.unread > 0 ? `, ${mem.unread} unread` : ""}`} className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
                <MessageCircle size={20} aria-hidden />
                {mem.unread > 0 ? <span aria-hidden className="absolute top-0.5 right-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">{mem.unread > 9 ? "9+" : mem.unread}</span> : null}
              </Link>
              <button type="button" disabled={m.removingId === mem.profile_id} onClick={() => setPending({ id: mem.profile_id, name: mem.display_name })} aria-label={`Remove ${mem.display_name}`} className="flex size-11 cursor-pointer items-center justify-center rounded-full text-destructive outline-none hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30 disabled:opacity-60">
                <Trash2 size={20} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="Back to your dashboard" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Members</h1>
        {m.unlocked && !m.membersLoading && !m.membersError ? <span className="rounded-full bg-brand-dark px-3 py-1 text-[13px] font-bold text-white" aria-label={`${m.members.length} members`}>{m.members.length}</span> : null}
      </div>
      {error ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{error}</p> : null}
      {body}

      {pending ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setPending(null); }}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="rm-title" aria-describedby="rm-text" className="w-full max-w-[420px] rounded-[24px] bg-white p-6 shadow-xl">
            <h2 id="rm-title" className="text-[20px] font-bold">Remove Member</h2>
            <p id="rm-text" className="mt-2 text-[14px] text-muted-foreground">Remove {pending.name} from your subscribers? They can re-subscribe at any time.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" autoFocus onClick={() => setPending(null)} className="min-h-12 cursor-pointer rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">Cancel</button>
              <button type="button" onClick={() => void confirmRemove()} className="min-h-12 cursor-pointer rounded-full bg-destructive px-6 text-[15px] font-bold text-white outline-none hover:bg-destructive/90 focus-visible:ring-4 focus-visible:ring-destructive/30">Remove</button>
            </div>
          </div>
        </div>
      ) : null}
      {toast.message ? <div role="status" className="fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#262626] px-5 py-3 text-[14px] text-white shadow-lg">{toast.message}</div> : null}
    </main>
  );
}
