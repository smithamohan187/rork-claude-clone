"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Search, SearchX, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSubscribedBusinesses } from "@/hooks/useSubscribedBusinesses";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import type { SubscribedBusiness } from "@/lib/api/services/subscription.service";
import { SubscribedCard, UnsubscribeDialog } from "./SubscribedCards";

const GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3";

// Placeholder cards while the list loads.
function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading your subscriptions" className={`${GRID} animate-pulse`}>
      {[0, 1, 2].map((i) => <div key={i} className="h-[360px] rounded-[20px] bg-input-fill" />)}
    </div>
  );
}

// "My Subscriptions" (web version of app/subscribed-businesses.tsx, "My Business Community"): the businesses the
// customer follows, with search, a category filter and Unsubscribe. A business account does not get this screen in the app, so it is sent to its dashboard.
export function SubscribedView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const subs = useSubscribedBusinesses(Boolean(user) && !isBusiness);
  const [target, setTarget] = useState<SubscribedBusiness | null>(null);

  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  const waiting = authLoading || !user || isBusiness || subs.isLoading;
  const none = subs.businesses.length === 0;

  let body;
  if (waiting) body = <ListSkeleton />;
  else if (subs.errorMessage) body = <SectionError message={subs.errorMessage} onRetry={subs.retry} />;
  else if (none) {
    body = (
      <div className="flex flex-col items-center gap-5">
        <div className="w-full max-w-xl">
          <EmptyBox icon={<Bell size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />} title="No subscriptions yet" hint="Subscribe to businesses to see them here." />
        </div>
        <Link
          href="/businesses"
          className="flex min-h-11 cursor-pointer items-center rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          Explore Businesses
        </Link>
      </div>
    );
  } else if (subs.filtered.length === 0) {
    body = (
      <div className="mx-auto w-full max-w-xl">
        <EmptyBox icon={<SearchX size={40} strokeWidth={1.5} className="text-brand-dark" aria-hidden />} title="No businesses found" hint="Try a different search or clear the category filter." />
      </div>
    );
  } else {
    body = <ul className={GRID}>{subs.filtered.map((b) => <SubscribedCard key={b.id} item={b} onUnsubscribe={setTarget} />)}</ul>;
  }

  const showControls = !waiting && !subs.errorMessage && !none;

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to Profile"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">My Subscriptions</h1>
          {!waiting && !subs.errorMessage ? (
            <p className="text-[13px] text-muted-foreground">{subs.businesses.length} {subs.businesses.length === 1 ? "business" : "businesses"}</p>
          ) : null}
        </div>
      </div>

      {showControls ? (
        <div className="flex flex-col gap-3">
          <div className="relative w-full md:max-w-md">
            <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={subs.searchQuery}
              onChange={(e) => subs.setSearchQuery(e.target.value)}
              placeholder="Search your subscriptions"
              aria-label="Search your subscriptions"
              className="h-11 w-full rounded-xl bg-input-fill pr-11 pl-10 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
            />
            {subs.searchQuery ? (
              <button
                type="button"
                onClick={() => subs.setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-0 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <X size={16} aria-hidden />
              </button>
            ) : null}
          </div>
          {/* Category chips wrap onto more lines on narrow screens, so nothing is cut off */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {subs.categories.map((c) => {
              const active = subs.activeFilter === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => subs.setActiveFilter(c)}
                  className={`min-h-11 max-w-full cursor-pointer truncate rounded-full px-4 text-[13px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
                    active ? "bg-brand-dark text-white" : "border border-[#e5e7eb] bg-white text-[#374151] hover:bg-light-green"
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {subs.actionError ? (
        <p role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">
          {subs.actionError}
          <button type="button" onClick={subs.clearActionError} className="min-h-11 shrink-0 cursor-pointer px-2 font-semibold underline outline-none focus-visible:ring-4 focus-visible:ring-primary/40">
            Dismiss
          </button>
        </p>
      ) : null}

      {body}

      <UnsubscribeDialog
        target={target}
        onClose={() => setTarget(null)}
        onConfirm={(id) => {
          subs.unsubscribe(id);
          setTarget(null);
        }}
      />
    </main>
  );
}
