"use client";

import { useState } from "react";
import { Calendar, Clock, Globe, Mail, MapPin, Phone, Tag } from "lucide-react";
import type { BusinessEvent, BusinessPost, Offer } from "@/lib/api/services/businessContent.service";
import type { BusinessProfile, BreakdownItem, ReviewItem } from "@/lib/api/services/businessProfile.service";
import { formatDate, formatDiscount, formatTime, initials, relativeDate } from "./format";
import { EmptyBox, FilterChips, Panel, SectionError, SectionLoading, Stars } from "./parts";

type Section<T> = { items: T[]; loading: boolean; error: string | null; retry: () => void };

// A card picture (or nothing when the item has no image or it fails to load).
function CardImage({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture; the backend host is not set up for next/image
    <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="aspect-[16/9] w-full object-cover" />
  );
}

const STATUS_STYLE: Record<string, string> = {
  active: "bg-light-green text-brand-dark",
  upcoming: "bg-light-green text-brand-dark",
  expired: "bg-input-fill text-muted-foreground",
  past: "bg-input-fill text-muted-foreground",
  disabled: "bg-input-fill text-muted-foreground",
  cancelled: "bg-error-tint text-destructive",
};

// Small coloured status pill ("Active", "Expired"...).
function StatusPill({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold capitalize ${STATUS_STYLE[status] ?? STATUS_STYLE.expired}`}>
      {status}
    </span>
  );
}

// ── Offers ───────────────────────────────────────────────────────────────────
type OfferFilter = "active" | "expired" | "all";

// The offers of the business as a grid of cards, with Active / Expired / All filters.
export function OffersTab({ section }: { section: Section<Offer> }) {
  const [filter, setFilter] = useState<OfferFilter>("active");
  // Disabled offers are owner business, so they never show here.
  const items = section.items.filter((o) => o.effective_status !== "disabled");
  const count = (f: OfferFilter) => (f === "all" ? items.length : items.filter((o) => o.effective_status === f).length);
  const shown = filter === "all" ? items : items.filter((o) => o.effective_status === filter);

  if (section.loading) return <SectionLoading label="Loading offers..." />;
  if (section.error) return <SectionError message={section.error} onRetry={section.retry} />;
  if (items.length === 0) return <EmptyBox title="No offers yet" hint="This business has not posted any offers." icon={<Tag className="text-brand-dark" aria-hidden />} />;

  return (
    <div>
      <FilterChips
        label="Filter offers"
        value={filter}
        onChange={setFilter}
        options={[
          { key: "active", label: "Active", count: count("active") },
          { key: "expired", label: "Expired", count: count("expired") },
          { key: "all", label: "All", count: count("all") },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyBox title={filter === "active" ? "No active offers" : "No expired offers"} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((offer) => (
            <li
              key={offer.id}
              className={`flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline ${offer.effective_status === "active" ? "" : "opacity-70"}`}
            >
              <CardImage src={offer.image_url} alt={offer.title} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-brand-dark px-2.5 py-1 text-[13px] font-bold text-white">{formatDiscount(offer)}</span>
                  <StatusPill status={offer.effective_status} />
                </div>
                <h3 className="text-[16px] font-bold break-words text-foreground">{offer.title}</h3>
                {offer.description ? <p className="line-clamp-3 text-[14px] break-words text-muted-foreground">{offer.description}</p> : null}
                {offer.expires_at ? (
                  <p className="mt-auto flex items-center gap-1.5 pt-1 text-[13px] text-placeholder">
                    <Clock size={13} aria-hidden />
                    {offer.effective_status === "expired" ? "Expired" : "Expires"} {formatDate(offer.expires_at)}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Events ───────────────────────────────────────────────────────────────────
type EventFilter = "upcoming" | "past" | "all";

// The events of the business, with Upcoming / Past / All filters.
export function EventsTab({ section }: { section: Section<BusinessEvent> }) {
  const [filter, setFilter] = useState<EventFilter>("upcoming");
  const items = section.items;
  const count = (f: EventFilter) => (f === "all" ? items.length : items.filter((e) => e.effective_status === f).length);
  const shown = filter === "all" ? items : items.filter((e) => e.effective_status === filter);

  if (section.loading) return <SectionLoading label="Loading events..." />;
  if (section.error) return <SectionError message={section.error} onRetry={section.retry} />;
  if (items.length === 0) return <EmptyBox title="No events yet" hint="This business has not posted any events." icon={<Calendar className="text-brand-dark" aria-hidden />} />;

  return (
    <div>
      <FilterChips
        label="Filter events"
        value={filter}
        onChange={setFilter}
        options={[
          { key: "upcoming", label: "Upcoming", count: count("upcoming") },
          { key: "past", label: "Past", count: count("past") },
          { key: "all", label: "All", count: count("all") },
        ]}
      />
      {shown.length === 0 ? (
        <EmptyBox title={filter === "upcoming" ? "No upcoming events" : "No past events"} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shown.map((event) => (
            <li
              key={event.id}
              className={`flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline ${event.effective_status === "upcoming" ? "" : "opacity-70"}`}
            >
              <CardImage src={event.image_url} alt={event.title} />
              <div className="flex flex-1 flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 rounded-lg bg-light-green px-2.5 py-1 text-[13px] font-bold text-brand-dark">
                    <Calendar size={13} aria-hidden />
                    {formatDate(event.starts_at)}
                  </span>
                  <StatusPill status={event.effective_status} />
                </div>
                <h3 className="text-[16px] font-bold break-words text-foreground">{event.title}</h3>
                <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                  <Clock size={13} aria-hidden className="shrink-0" />
                  {formatTime(event.starts_at)}
                  {event.ends_at ? ` - ${formatTime(event.ends_at)}` : ""}
                </p>
                {event.location ? (
                  <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <MapPin size={13} aria-hidden className="shrink-0" />
                    <span className="break-words">{event.location}</span>
                  </p>
                ) : null}
                {event.description ? <p className="line-clamp-3 text-[14px] break-words text-muted-foreground">{event.description}</p> : null}
                <p className="mt-auto flex items-center gap-1.5 pt-1 text-[13px] font-semibold text-brand-dark">
                  {event.is_free ? "Free" : event.price ? `Price: ${event.price}` : "Paid event"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Posts ────────────────────────────────────────────────────────────────────
// The posts of the business, newest first.
export function PostsTab({ section }: { section: Section<BusinessPost> }) {
  if (section.loading) return <SectionLoading label="Loading posts..." />;
  if (section.error) return <SectionError message={section.error} onRetry={section.retry} />;
  if (section.items.length === 0) return <EmptyBox title="No posts yet" hint="This business has not posted anything yet." />;
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {section.items.map((post) => (
        <li key={post.id} className="flex flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
          <CardImage src={post.image_url} alt={post.title} />
          <div className="flex flex-col gap-2 p-4">
            <h3 className="text-[16px] font-bold break-words text-foreground">{post.title}</h3>
            <p className="line-clamp-5 text-[14px] break-words whitespace-pre-line text-muted-foreground">{post.content}</p>
            <p className="text-[13px] text-placeholder">{relativeDate(post.created_at)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ── About ────────────────────────────────────────────────────────────────────
// One line of the contact list: icon, label and value (a link when `href` is given).
function InfoRow({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-light-green text-brand-dark">{icon}</span>
      <div className="min-w-0">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="cursor-pointer text-[15px] font-semibold break-words text-brand-dark underline-offset-2 hover:underline focus-visible:underline">
            {value}
          </a>
        ) : (
          <p className="text-[15px] font-semibold break-words text-foreground">{value}</p>
        )}
      </div>
    </div>
  );
}

// Only let http(s) addresses become links (a business could type anything as its website).
function safeWebsite(url: string): string | undefined {
  const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

// Description, contact details and opening hours.
export function AboutTab({ business, address, hours }: { business: BusinessProfile; address: string; hours: { day: string; text: string }[] }) {
  const hasContact = Boolean(address || business.phone || business.email || business.website);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {business.description ? (
        <div className="md:col-span-2">
          <Panel title="About">
            <p className="text-[15px] break-words whitespace-pre-line text-muted-foreground">{business.description}</p>
          </Panel>
        </div>
      ) : null}
      <Panel title="Contact">
        {hasContact ? (
          <div className="flex flex-col gap-4">
            {address ? <InfoRow icon={<MapPin size={16} />} label="Address" value={address} /> : null}
            {business.phone ? <InfoRow icon={<Phone size={16} />} label="Phone" value={business.phone} href={`tel:${business.phone}`} /> : null}
            {business.email ? <InfoRow icon={<Mail size={16} />} label="Email" value={business.email} href={`mailto:${business.email}`} /> : null}
            {business.website ? <InfoRow icon={<Globe size={16} />} label="Website" value={business.website} href={safeWebsite(business.website)} /> : null}
          </div>
        ) : (
          <p className="text-[14px] text-muted-foreground">No contact details added yet.</p>
        )}
      </Panel>
      <Panel title="Opening hours" icon={<Clock size={18} className="text-brand-dark" aria-hidden />}>
        {hours.length > 0 ? (
          <dl className="flex flex-col gap-2 text-[14px]">
            {hours.map((h) => (
              <div key={h.day} className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{h.day}</dt>
                <dd className={`text-right font-semibold ${h.text === "Closed" ? "text-placeholder" : "text-foreground"}`}>{h.text}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-[14px] text-muted-foreground">Hours not available.</p>
        )}
      </Panel>
    </div>
  );
}

// ── Reviews ──────────────────────────────────────────────────────────────────
// Average rating with a 5 to 1 star bar chart on one side and the written reviews on the other.
export function ReviewsSection({
  average,
  count,
  breakdown,
  reviews,
  loading,
  error,
  canRate = false,
  children,
}: {
  average: number;
  count: number;
  breakdown: BreakdownItem[];
  reviews: ReviewItem[];
  loading: boolean;
  error: string | null;
  canRate?: boolean;
  // The "rate this business" form, shown above the numbers (it decides for itself who may rate).
  children?: React.ReactNode;
}) {
  const written = reviews.filter((r) => r.review_text);
  return (
    <Panel title="Ratings & reviews">
      {children}
      {loading ? (
        <SectionLoading label="Loading reviews..." />
      ) : error ? (
        <SectionError message={error} />
      ) : count === 0 ? (
        <p className="text-[14px] text-muted-foreground">{canRate ? "No ratings yet — be the first!" : "No ratings yet"}</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,260px)_1fr]">
          <div>
            <p className="text-[40px] leading-none font-bold text-foreground">{average.toFixed(1)}</p>
            <div className="mt-2">
              <Stars rating={average} size={18} />
            </div>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {count} {count === 1 ? "rating" : "ratings"}
            </p>
            <div className="mt-4 flex flex-col gap-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const row = breakdown.find((b) => b.rating === star);
                return (
                  <div key={star} className="flex items-center gap-2 text-[13px] text-muted-foreground">
                    <span className="w-3 text-right">{star}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-input-fill">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${row?.percentage ?? 0}%` }} />
                    </div>
                    <span className="w-6 text-right">{row?.count ?? 0}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="min-w-0">
            {written.length === 0 ? (
              <p className="text-[14px] text-muted-foreground">No written reviews yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-hairline">
                {written.map((r) => (
                  <li key={r.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-green text-[14px] font-bold text-brand-dark" aria-hidden>
                      {initials(r.display_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold text-foreground">
                        {r.display_name}
                        <Stars rating={r.rating} size={13} />
                        <span className="sr-only">{r.rating} out of 5 stars</span>
                      </p>
                      <p className="mt-1 text-[14px] break-words whitespace-pre-line text-muted-foreground">{r.review_text}</p>
                      <p className="mt-1 text-[12px] text-placeholder">{relativeDate(r.updated_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
