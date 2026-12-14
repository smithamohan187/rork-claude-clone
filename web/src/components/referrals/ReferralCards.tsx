import Link from "next/link";
import { CheckCircle2, MapPin, MessageCircle, Smartphone, Store } from "lucide-react";
import { Avatar } from "@/components/detail/Avatar";
import { resolveMediaUrl } from "@/lib/api/client";
import type { CombinedReferral } from "@/lib/api/services/referrals.service";

// "05 Mar 2026" (same date style as the app's list).
function joinedDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

// Small pill saying whether the invite was to TouchPoint itself or to one business.
function TypeBadge({ isApp }: { isApp: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-dark px-2.5 py-1 text-[11px] font-bold text-white">
      {isApp ? <Smartphone size={11} aria-hidden /> : <Store size={11} aria-hidden />}
      {isApp ? "TouchPoint" : "Business"}
    </span>
  );
}

// One person from the My Referrals list. The top part opens their public profile, as in the app.
// The row has no business id, so the business name cannot link to its page.
export function ReferralCard({ item }: { item: CombinedReferral }) {
  const isApp = item.joined_context === "touchpoints";
  const destination = isApp ? "TouchPoint" : (item.business_name ?? "a business");
  const iInvited = item.direction === "joined_via_me";

  return (
    <li className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
      <div className={isApp ? "h-1 bg-primary" : "h-1 bg-brand-dark"} aria-hidden />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link
          href={`/public-profile?profileId=${encodeURIComponent(item.profile_id)}`}
          aria-label={`View ${item.display_name}'s profile`}
          className="-m-1 flex min-h-11 items-start gap-3 rounded-xl p-1 outline-none transition hover:bg-light-green/40 focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <Avatar name={item.display_name} url={resolveMediaUrl(item.avatar_url)} size={48} />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 block text-[16px] font-bold break-words text-foreground">{item.display_name}</span>
            <span className="block text-[12px] text-muted-foreground">Joined: {joinedDate(item.joined_at)}</span>
            <span className="block text-[12px] text-muted-foreground">{iInvited ? "You invited them" : "They invited you"}</span>
          </span>
          <TypeBadge isApp={isApp} />
        </Link>

        <div className="h-px bg-hairline" aria-hidden />

        <div className="flex items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-brand-dark">
            {isApp ? <MapPin size={14} className="shrink-0" aria-hidden /> : <Store size={14} className="shrink-0" aria-hidden />}
            <span className="line-clamp-2 break-words">Referred to {destination}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-light-green px-2.5 py-1 text-[11px] font-bold text-brand-dark">
            <CheckCircle2 size={12} aria-hidden />
            Joined
          </span>
        </div>

        <div className="mt-auto flex justify-end">
          <Link
            href={`/messages?type=friend&to=${encodeURIComponent(item.profile_id)}`}
            aria-label={`Chat with ${item.display_name}`}
            className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-light-green px-3.5 text-[13px] font-semibold text-brand-dark outline-none transition hover:bg-primary/20 focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <MessageCircle size={14} aria-hidden />
            Chat
          </Link>
        </div>
      </div>
    </li>
  );
}
