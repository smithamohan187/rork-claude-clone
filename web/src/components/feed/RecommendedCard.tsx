"use client";

import Link from "next/link";
import { Loader2, Users } from "lucide-react";
import type { RecommendedBusiness } from "@/lib/api/services/feed.service";
import { Avatar } from "@/components/detail/Avatar";

// A suggested business as one row: logo, name, category, followers and Subscribe / View profile.
export function RecommendedCard({
  business,
  busy,
  onSubscribe,
}: {
  business: RecommendedBusiness;
  busy: boolean;
  onSubscribe: () => void;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-hairline px-3 py-3 md:px-1">
      <span className="rounded-full bg-gradient-to-tr from-brand-dark to-primary p-[2px]">
        <span className="block rounded-full bg-white p-[2px]">
          <Avatar name={business.name} url={business.logo_url} size={44} />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={`/business-profile/${business.id}`}
          className="block cursor-pointer truncate text-[14px] font-bold text-foreground outline-none hover:underline focus-visible:underline"
        >
          {business.name}
        </Link>
        <p className="flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
          {business.category ? <span className="truncate">{business.category}</span> : null}
          <span className="flex items-center gap-1">
            <Users size={12} aria-hidden /> {business.subscriber_count}
          </span>
        </p>
        <Link href={`/business-profile/${business.id}`} className="cursor-pointer text-[12px] font-semibold text-brand-dark outline-none hover:underline focus-visible:underline">
          View profile
        </Link>
      </div>
      <button
        type="button"
        onClick={onSubscribe}
        disabled={busy}
        className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-brand-dark px-5 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
        Subscribe
      </button>
    </li>
  );
}
