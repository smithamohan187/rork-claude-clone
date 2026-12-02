"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, CircleCheck, MapPin, Star, Users } from "lucide-react";
import type { BusinessDirectoryItem } from "@/lib/api/services/businessDirectory.service";
import { CategoryIcon } from "./CategoryIcon";

// 1200 becomes "1.2k"; smaller numbers stay as they are (same as the app).
function formatCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

// One business in the directory grid. The whole card links to the business page.
export function BusinessCard({ item }: { item: BusinessDirectoryItem }) {
  // If the logo address is broken, show the placeholder instead of a broken picture.
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <Link
      href={`/business-profile/${item.id}`}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] outline-none ring-1 ring-hairline transition hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(0,0,0,0.16)] focus-visible:ring-4 focus-visible:ring-primary/50"
    >
      <div className="relative aspect-[16/10] w-full bg-light-green">
        {item.logo_url && !logoFailed ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted logo; the backend host is not set up for next/image
          <img
            src={item.logo_url}
            alt={`${item.name} logo`}
            loading="lazy"
            onError={() => setLogoFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-brand-dark" aria-hidden>
            <Building2 size={40} />
          </div>
        )}
        <div className="absolute inset-0 bg-black/5" aria-hidden />

        <span className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-lg border border-gold/60 bg-black/75 px-2 py-1 text-[12px] font-bold text-[#FFD166]">
          <Star aria-hidden size={11} fill="currentColor" />
          {item.avg_rating != null ? item.avg_rating.toFixed(1) : "New"}
        </span>
        <span
          className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-lg bg-black/60 px-2 py-1 text-[12px] font-bold text-white"
          title={`${item.subscriber_count} subscribers`}
        >
          <Users aria-hidden size={11} className="text-gold" />
          <span className="sr-only">Subscribers: </span>
          {formatCount(item.subscriber_count)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h2 className="truncate text-[17px] font-bold text-foreground group-hover:text-brand-dark">{item.name}</h2>

        {item.category_name ? (
          <span className="flex w-fit max-w-full items-center gap-1.5 rounded-md bg-light-green px-2.5 py-1 text-[12px] font-semibold text-brand-dark">
            <CategoryIcon name={item.category_icon} size={12} />
            <span className="truncate">{item.category_name}</span>
          </span>
        ) : null}

        {item.city ? (
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <MapPin aria-hidden size={13} className="shrink-0 text-placeholder" />
            <span className="truncate">{item.city}</span>
          </p>
        ) : null}

        <p className="text-[13px] text-placeholder">
          {item.rating_count > 0
            ? `${item.rating_count} ${item.rating_count === 1 ? "rating" : "ratings"}`
            : "No ratings yet"}
        </p>

        {item.is_subscribed ? (
          <span className="mt-1 flex w-fit items-center gap-1 rounded-full bg-light-green px-2.5 py-1 text-[12px] font-semibold text-brand-dark">
            <CircleCheck aria-hidden size={13} />
            Subscribed
          </span>
        ) : null}
      </div>
    </Link>
  );
}
