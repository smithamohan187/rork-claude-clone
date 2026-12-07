"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Bookmark, Calendar, Clock, Heart, MapPin, Star } from "lucide-react";
import { Avatar } from "@/components/detail/Avatar";
import { formatNumber } from "@/components/business-profile/format";
import type { SavedBusinessItem } from "@/lib/api/services/savedBusiness.service";
import type { SavedEventItem } from "@/lib/api/services/savedEvent.service";
import type { SavedOfferItem } from "@/lib/api/services/savedOffer.service";
import type { SavedPostItem } from "@/lib/api/services/savedPost.service";

const CARD = "rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline";
const STRETCH =
  "absolute inset-0 z-0 cursor-pointer rounded-[20px] outline-none focus-visible:ring-4 focus-visible:ring-primary/40";
const REMOVE_BTN =
  "relative z-10 inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40";
const BADGE = "w-fit rounded-md px-2 py-0.5 text-[12px] font-bold";

// Has this offer run out? (Same rule as the app: its end date is in the past.)
export function isOfferExpired(offer: SavedOfferItem): boolean {
  if (offer.status === "expired") return true;
  return offer.expires_at ? new Date(offer.expires_at).getTime() < Date.now() : false;
}

// Is this event still to come? (The app counts "upcoming" and "ongoing" as upcoming, everything else as past.)
export function isEventUpcoming(event: SavedEventItem): boolean {
  return event.status === "upcoming" || event.status === "ongoing";
}

// "Expires 5 Jan 2027" or "Expired 5 Jan 2027", or "No expiry".
function expiryText(iso: string | null): string {
  if (!iso) return "No expiry";
  const d = new Date(iso);
  const text = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return `${d.getTime() < Date.now() ? "Expired" : "Expires"} ${text}`;
}

// A favourite business: logo, name, category and city, rating, subscribers, and a heart to remove it.
export function FavouriteCard({ item, onRemove }: { item: SavedBusinessItem; onRemove: (id: string) => void }) {
  const meta = [item.category_name, item.city].filter(Boolean).join(" · ");
  return (
    <li className={`${CARD} group relative flex flex-col gap-3 p-5 transition hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]`}>
      <Link href={`/business-profile/${item.id}`} aria-label={`Open ${item.name}`} className={STRETCH} />
      <div className="pointer-events-none flex items-center gap-3">
        <Avatar name={item.name} url={item.logo_url} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-bold text-brand-dark">{item.name}</p>
          {meta ? <p className="truncate text-[13px] text-muted-foreground">{meta}</p> : null}
          {item.avg_rating != null ? (
            <p className="flex items-center gap-1 text-[13px] text-muted-foreground">
              <Star size={13} className="fill-gold text-gold" aria-hidden />
              {item.avg_rating.toFixed(1)}
            </p>
          ) : null}
        </div>
        <span className="size-11 shrink-0" aria-hidden />
      </div>
      <div className="absolute right-4 top-4 z-10">
        <button type="button" onClick={() => onRemove(item.id)} aria-label={`Remove ${item.name} from favourites`} title="Remove from favourites" className={`${REMOVE_BTN} text-destructive`}>
          <Heart size={22} fill="currentColor" aria-hidden />
        </button>
      </div>
      <div className="pointer-events-none mt-auto flex items-center justify-between gap-2 border-t border-hairline pt-3 text-[13px]">
        <span className="text-muted-foreground">{formatNumber(item.subscriber_count)} {item.subscriber_count === 1 ? "subscriber" : "subscribers"}</span>
        <span className="font-bold text-brand-dark group-hover:underline">View Business →</span>
      </div>
    </li>
  );
}

// A saved offer: business, title, expiry. Ended offers are faded, marked EXPIRED and cannot be opened (like the app).
export function OfferCard({ item, onRemove }: { item: SavedOfferItem; onRemove: (id: string) => void }) {
  const expired = isOfferExpired(item);
  return (
    <li className={`${CARD} group relative flex flex-col gap-3 p-5 transition ${expired ? "opacity-70" : "hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]"}`}>
      {expired ? null : <Link href={`/offers/${item.id}`} aria-label={`Open offer ${item.title}`} className={STRETCH} />}
      <div className="pointer-events-none flex items-start gap-3">
        <Avatar name={item.business_name} url={item.business_logo} size={40} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className={`${BADGE} bg-light-green text-brand-dark`}>Offer</span>
            {expired ? <span className="text-[11px] font-bold tracking-[1px] text-destructive">EXPIRED</span> : null}
          </span>
          <p className="line-clamp-2 text-[15px] font-bold text-brand-dark">{item.title}</p>
          <p className="truncate text-[13px] text-muted-foreground">{item.business_name}</p>
        </div>
        <span className="size-11 shrink-0" aria-hidden />
      </div>
      <RemoveBookmark onRemove={() => onRemove(item.id)} label={`Remove ${item.title} from saved`} />
      <div className="pointer-events-none mt-auto flex items-center justify-between gap-2 border-t border-hairline pt-3 text-[13px]">
        <span className={`flex items-center gap-1.5 ${expired ? "text-destructive" : "text-brand-dark"}`}>
          <Calendar size={13} aria-hidden />
          {expiryText(item.expires_at)}
        </span>
        {expired ? <span className="text-destructive">Offer ended</span> : <span className="font-bold text-brand-dark group-hover:underline">View Offer →</span>}
      </div>
    </li>
  );
}

// The bookmark button in the top right corner of a card; clicking it removes the item.
function RemoveBookmark({ onRemove, label }: { onRemove: () => void; label: string }) {
  return (
    <div className="absolute right-4 top-4 z-10">
      <button type="button" onClick={onRemove} aria-label={label} title="Remove from saved" className={`${REMOVE_BTN} text-brand-dark`}>
        <Bookmark size={22} fill="currentColor" aria-hidden />
      </button>
    </div>
  );
}

// Small line with an icon, used for the time and place of an event.
function MetaLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-brand-dark">
      <span className="shrink-0" aria-hidden>{icon}</span>
      <span className="truncate">{children}</span>
    </span>
  );
}

// "10:30 AM"
function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

// A saved event: date block, kind, title, business, time and place. Past events are faded and say "Ended".
export function EventCard({ item, onRemove }: { item: SavedEventItem; onRemove: (id: string) => void }) {
  const upcoming = isEventUpcoming(item);
  const start = new Date(item.starts_at);
  const month = start.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const time = item.ends_at ? `${timeOf(item.starts_at)} – ${timeOf(item.ends_at)}` : timeOf(item.starts_at);
  return (
    <li className={`${CARD} group relative flex flex-col gap-3 p-5 transition hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)] ${upcoming ? "" : "opacity-75"}`}>
      <Link href={`/events/${item.id}`} aria-label={`Open event ${item.title}`} className={STRETCH} />
      <div className="pointer-events-none flex items-start gap-3">
        <div className="flex size-[54px] shrink-0 flex-col items-center justify-center rounded-xl bg-light-green text-brand-dark">
          <span className="text-[10px] font-bold tracking-[0.5px]">{month}</span>
          <span className="text-[20px] font-bold leading-none">{start.getDate()}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className={`${BADGE} bg-light-green text-brand-dark`}>{item.event_type ?? "Event"}</span>
            <span className={`${BADGE} ${upcoming ? "bg-light-green text-brand-dark" : "bg-input-fill text-muted-foreground"}`}>{upcoming ? "Upcoming" : "Ended"}</span>
          </span>
          <p className="line-clamp-2 text-[15px] font-bold text-brand-dark">{item.title}</p>
          <p className="flex items-center gap-1.5 truncate text-[13px] text-muted-foreground">
            <Avatar name={item.business_name} url={item.business_logo} size={16} />
            <span className="truncate">{item.business_name}</span>
          </p>
        </div>
        <span className="size-11 shrink-0" aria-hidden />
      </div>
      <RemoveBookmark onRemove={() => onRemove(item.id)} label={`Remove ${item.title} from saved`} />
      <div className="pointer-events-none mt-auto flex items-end justify-between gap-3 border-t border-hairline pt-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <MetaLine icon={<Clock size={13} />}>{time}</MetaLine>
          {item.location ? <MetaLine icon={<MapPin size={13} />}>{item.location}</MetaLine> : null}
        </div>
        <span className="shrink-0 text-[13px] font-bold text-brand-dark group-hover:underline">View Event →</span>
      </div>
    </li>
  );
}

// A saved post: business, title and the first lines of the text.
export function PostCard({ item, onRemove }: { item: SavedPostItem; onRemove: (id: string) => void }) {
  return (
    <li className={`${CARD} group relative flex flex-col gap-3 p-5 transition hover:shadow-[0_6px_18px_rgba(0,0,0,0.12)]`}>
      <Link href={`/posts/${item.id}`} aria-label={`Open post ${item.title}`} className={STRETCH} />
      <div className="pointer-events-none flex items-start gap-3">
        <Avatar name={item.business_name} url={item.business_logo} size={44} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className={`${BADGE} bg-light-green text-brand-dark`}>Post</span>
          <p className="line-clamp-2 text-[15px] font-bold text-brand-dark">{item.title}</p>
          <p className="truncate text-[13px] text-muted-foreground">{item.business_name}</p>
          {item.content ? <p className="line-clamp-2 text-[13px] break-words text-placeholder">{item.content}</p> : null}
        </div>
        <span className="size-11 shrink-0" aria-hidden />
      </div>
      <RemoveBookmark onRemove={() => onRemove(item.id)} label={`Remove ${item.title} from saved`} />
      <div className="pointer-events-none mt-auto flex justify-end border-t border-hairline pt-3 text-[13px]">
        <span className="font-bold text-brand-dark group-hover:underline">View Post →</span>
      </div>
    </li>
  );
}
