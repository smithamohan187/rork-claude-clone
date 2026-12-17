"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, SearchX, UserPlus, Users, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyReferrals } from "@/hooks/useMyReferrals";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import type { ReferralDirection } from "@/lib/api/services/referrals.service";
import { ReferralCard } from "./ReferralCards";

const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3";

const FILTERS: { key: ReferralDirection; label: string }[] = [
  { key: "all", label: "All" },
  { key: "joined_via_me", label: "Joined via me" },
  { key: "i_joined_via", label: "I joined via" },
];

// Same look for every "Invite Friends" button on the page.
const INVITE_BUTTON =
  "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40";

// Placeholder cards while the list loads.
function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading your referrals" className={`${GRID} animate-pulse`}>
      {[0, 1, 2].map((i) => <div key={i} className="h-[190px] rounded-[20px] bg-input-fill" />)}
    </div>
  );
}

// "My Referrals" (web version of app/my-referrals.tsx, called Trusted Friends in the Settings list): everyone who
// joined through your invite, or whose invite you joined through, TouchPoint-wide and per business, with search and a
// filter. A business account does not get this screen in the app's menu, so it is sent to its dashboard.
export function MyReferralsView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const refs = useMyReferrals(Boolean(user) && !isBusiness);

  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  const waiting = authLoading || !user || isBusiness || refs.isLoading;
  const none = refs.referrals.length === 0;
  const searching = refs.searchedFor.length > 0;
  const filtered = refs.direction !== "all";

  let body;
  if (waiting) body = <ListSkeleton />;
  else if (refs.errorMessage) body = <SectionError message={refs.errorMessage} onRetry={refs.retry} />;
  else if (none && (searching || filtered)) {
    body = (
      <div className="mx-auto w-full max-w-xl">
        <EmptyBox
          icon={<SearchX size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
          title="No matches"
          hint={searching ? `No referrals match "${refs.searchedFor}"` : "Nobody is in this list yet."}
        />
      </div>
    );
  } else if (none) {
    body = (
      <div className="flex flex-col items-center gap-5">
        <div className="w-full max-w-xl">
          <EmptyBox
            icon={<Users size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />}
            title="No referrals yet"
            hint="Share your referral link to get started."
          />
        </div>
        <Link href="/invite-friends/contacts" className={INVITE_BUTTON}>
          <UserPlus size={16} aria-hidden />
          Invite Friends to TouchPoint
        </Link>
      </div>
    );
  } else {
    body = (
      <ul className={GRID}>
        {refs.referrals.map((r, n) => (
          <ReferralCard key={`${r.profile_id}-${r.joined_context}-${r.business_name ?? ""}-${r.direction}-${n}`} item={r} />
        ))}
      </ul>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to Profile"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">My Referrals</h1>
          <p className="text-[13px] text-muted-foreground">Friends you&apos;ve brought into TouchPoint</p>
        </div>
        <Link href="/invite-friends/contacts" className={`${INVITE_BUTTON} hidden sm:flex`}>
          <UserPlus size={16} aria-hidden />
          Invite Friends to TouchPoint
        </Link>
      </div>

      {!waiting && !refs.errorMessage ? (
        <span className="flex w-fit items-center gap-1.5 rounded-full bg-light-green px-3.5 py-2 text-[13px] font-bold text-brand-dark">
          <Users size={14} aria-hidden />
          {refs.referrals.length} {refs.referrals.length === 1 ? "Friend" : "Friends"}
        </span>
      ) : null}

      {/* The search and filters stay visible even when a search finds nothing, so it can be changed. */}
      {!waiting && !refs.errorMessage && (!none || searching || filtered) ? (
        <div className="flex flex-col gap-3">
          <div className="relative w-full md:max-w-md">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={refs.search}
              onChange={(e) => refs.setSearch(e.target.value)}
              placeholder="Search by name or business..."
              aria-label="Search your referrals"
              className="h-11 w-full rounded-xl bg-input-fill pr-11 pl-10 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
            />
            {refs.search ? (
              <button
                type="button"
                onClick={() => refs.setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <X size={16} aria-hidden />
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter referrals">
            {FILTERS.map((f) => {
              const active = refs.direction === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => refs.setDirection(f.key)}
                  className={`min-h-11 cursor-pointer rounded-full px-4 text-[13px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
                    active ? "bg-brand-dark text-white" : "border border-[#e5e7eb] bg-white text-[#374151] hover:bg-light-green"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {body}

      {/* On phones the header button is hidden, so the page has one here instead (not shown in the empty state, which has its own). */}
      {!waiting && !refs.errorMessage && !none ? (
        <Link href="/invite-friends/contacts" className={`${INVITE_BUTTON} sm:hidden`}>
          <UserPlus size={16} aria-hidden />
          Invite Friends to TouchPoint
        </Link>
      ) : null}
    </main>
  );
}
