"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import type { BusinessProfile } from "@/lib/api/services/businessProfile.service";
import { initials } from "@/components/business-profile/format";

// The business behind an offer, event or post: round logo, name, category, city and a link to its profile.
export function BusinessStrip({ business }: { business: BusinessProfile }) {
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <div className="size-12 shrink-0 overflow-hidden rounded-full bg-light-green">
        {business.logo_url && !logoFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted logo; the backend host is not set up for next/image
          <img src={business.logo_url} alt="" onError={() => setLogoFailed(true)} className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-[16px] font-bold text-brand-dark" aria-hidden>
            {initials(business.name) || "B"}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-foreground">{business.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {business.category_name ? (
            <span className="rounded-full bg-light-green px-2 py-0.5 text-[11px] font-semibold text-brand-dark">{business.category_name}</span>
          ) : null}
          {business.city ? (
            <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
              <MapPin size={12} aria-hidden />
              {business.city}
            </span>
          ) : null}
        </div>
      </div>
      <Link
        href={`/business-profile/${business.id}`}
        className="flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
      >
        View Business
      </Link>
    </div>
  );
}
