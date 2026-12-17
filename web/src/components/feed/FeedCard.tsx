"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Calendar, Clock, Flame, Heart, MessageCircle, Play, Share2 } from "lucide-react";
import type { FeedItem } from "@/lib/api/services/feed.service";
import { useFeedCard } from "@/hooks/useFeedCard";
import { Avatar } from "@/components/detail/Avatar";
import { CommentsSection } from "@/components/detail/CommentsSection";
import { LikersDialog } from "@/components/detail/LikersDialog";
import { ShareDialog } from "@/components/share/ShareDialog";
import { formatDate, formatTime, relativeDate } from "@/components/business-profile/format";
import { formatEventPrice, formatMoney, getCountdown } from "@/lib/contentFormat";

const TYPE_LABELS: Record<string, string> = { promotion: "Promotion", discount: "Discount", flash_sale: "Flash Sale" };
const KIND_LABEL = { offer: "Offer", event: "Event", post: "Post" } as const;
const DETAIL_PATH = { offer: "offers", event: "events", post: "posts" } as const;

const ICON_BTN =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed";
const PILL = "rounded-md px-2 py-0.5 text-[12px] font-bold";

// The picture of a post (4:5 on phones, square on bigger screens). A green icon block when the item has none.
function Media({ item, href }: { item: FeedItem; href: string }) {
  const [failed, setFailed] = useState(false);
  const hasImage = item.image_url && !failed;
  // Text-only posts have no media area at all.
  if (!hasImage && item.item_type === "post" && !item.video_url) return null;
  return (
    <Link href={href} aria-label={item.title} className="relative block aspect-[4/5] w-full cursor-pointer overflow-hidden bg-light-green outline-none focus-visible:ring-4 focus-visible:ring-primary/50 md:aspect-square">
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture; the backend host is not set up for next/image
        <img src={item.image_url!} alt="" loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center text-brand-dark" aria-hidden>
          {item.video_url ? <Play size={48} /> : item.item_type === "event" ? <Calendar size={48} /> : <Flame size={48} />}
        </span>
      )}
    </Link>
  );
}

// One offer, event or post in the home feed, laid out like an Instagram post: header, picture,
// action row, likes, caption, details and comments, in one flat block.
export function FeedCard({ item }: { item: FeedItem }) {
  const { card, like, save } = useFeedCard(item);
  const [likersOpen, setLikersOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const href = `/${DETAIL_PATH[item.item_type]}/${item.item_id}`;
  const countdown = item.item_type === "offer" ? getCountdown(item.relevant_date) : null;
  const hasPrices = item.item_type === "offer" && item.original_price != null && Number(item.original_price) > 0;
  const longText = (item.content?.length ?? 0) > 110 || (item.content?.split("\n").length ?? 0) > 2;
  const itemKey = ["feed-card", "comments", item.item_type, item.item_id] as const;

  return (
    <li className="border-b border-hairline pb-3">
      {/* Header: logo with a green ring, business name, tag and time */}
      <div className="flex items-center gap-3 px-3 py-3 md:px-1">
        <span className="rounded-full bg-gradient-to-tr from-brand-dark to-primary p-[2px]">
          <span className="block rounded-full bg-white p-[2px]">
            <Avatar name={item.business_name} url={item.business_logo} size={36} />
          </span>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <Link
            href={`/business-profile/${item.business_id}`}
            className="block cursor-pointer truncate text-[14px] font-bold text-foreground outline-none hover:underline focus-visible:underline"
          >
            {item.business_name}
          </Link>
          <p className="text-[12px] text-placeholder">
            <span className="font-semibold text-brand-dark">{KIND_LABEL[item.item_type]}</span> · {relativeDate(item.created_at)}
          </p>
        </div>
      </div>

      <Media item={item} href={href} />

      {/* Actions */}
      <div className="flex items-center gap-1 px-1 pt-2 md:px-0">
        <button
          type="button"
          onClick={like.toggle}
          disabled={item.is_owner || like.isBusy}
          aria-pressed={card.liked_by_me}
          aria-label={card.liked_by_me ? "Unlike" : "Like"}
          title={item.is_owner ? "You cannot like your own content" : undefined}
          className={`${ICON_BTN} ${card.liked_by_me ? "text-destructive" : "text-foreground"} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <Heart size={24} fill={card.liked_by_me ? "currentColor" : "none"} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          aria-label="Comments"
          aria-expanded={commentsOpen}
          className={`${ICON_BTN} text-foreground`}
        >
          <MessageCircle size={24} aria-hidden />
        </button>
        <button type="button" onClick={() => setShareOpen(true)} aria-label="Share" className={`${ICON_BTN} text-foreground`}>
          <Share2 size={24} aria-hidden />
        </button>
        <button
          type="button"
          onClick={save.toggle}
          disabled={save.isBusy}
          aria-pressed={card.is_saved}
          aria-label={card.is_saved ? "Remove from saved" : "Save"}
          className={`${ICON_BTN} ml-auto text-foreground disabled:opacity-60`}
        >
          <Bookmark size={24} fill={card.is_saved ? "currentColor" : "none"} aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-1.5 px-3 md:px-1">
        {card.like_count > 0 ? (
          <button
            type="button"
            onClick={() => setLikersOpen(true)}
            className="w-fit cursor-pointer text-[14px] font-bold text-foreground outline-none hover:underline focus-visible:underline"
          >
            {card.like_count} {card.like_count === 1 ? "like" : "likes"}
          </button>
        ) : null}

        <p className="text-[14px] break-words text-foreground">
          <Link href={href} className="cursor-pointer font-bold outline-none hover:underline focus-visible:underline">
            {item.title}
          </Link>
          {item.content ? (
            <span className={`mt-0.5 block whitespace-pre-line text-muted-foreground ${expanded ? "" : "line-clamp-2"}`}>{item.content}</span>
          ) : null}
        </p>
        {longText && !expanded ? (
          <button type="button" onClick={() => setExpanded(true)} className="w-fit cursor-pointer text-[14px] text-placeholder outline-none hover:underline focus-visible:underline">
            more
          </button>
        ) : null}

        {/* Offer / event details as small pills and one-line text */}
        <div className="flex flex-wrap items-center gap-1.5">
          {item.item_type === "offer" && item.offer_type && TYPE_LABELS[item.offer_type] ? (
            <span className={`${PILL} bg-brand-dark text-white`}>{TYPE_LABELS[item.offer_type]}</span>
          ) : null}
          {item.is_hot ? (
            <span className={`${PILL} flex items-center gap-1 bg-error-tint text-destructive`}>
              <Flame size={12} aria-hidden /> Hot
            </span>
          ) : null}
          {item.item_type === "event" ? (
            <span className={`${PILL} bg-light-green text-brand-dark`}>{item.is_free ? "Free" : item.price ? formatEventPrice(item.price) : "Paid event"}</span>
          ) : null}
          {item.promo_code ? <span className={`${PILL} bg-input-fill text-foreground`}>Code: {item.promo_code}</span> : null}
          {hasPrices ? (
            <span className="text-[13px]">
              <span className="text-placeholder line-through">{formatMoney(Number(item.original_price))}</span>
              {item.discount_value ? (
                <span className="ml-1.5 font-bold text-brand-dark">{formatMoney(Number(item.original_price) * (1 - Number(item.discount_value) / 100))}</span>
              ) : null}
            </span>
          ) : null}
        </div>
        {item.item_type === "event" && item.relevant_date ? (
          <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <Calendar size={13} aria-hidden className="shrink-0" />
            {formatDate(item.relevant_date)}, {formatTime(item.relevant_date)}
          </p>
        ) : null}
        {countdown && item.relevant_date ? (
          <p className={`flex items-center gap-1.5 text-[13px] ${countdown.soon ? "font-semibold text-destructive" : "text-placeholder"}`}>
            <Clock size={13} aria-hidden />
            {countdown.label}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          className="w-fit cursor-pointer text-[14px] text-placeholder outline-none hover:underline focus-visible:underline"
        >
          {commentsOpen ? "Hide comments" : card.comment_count > 0 ? `View all ${card.comment_count} ${card.comment_count === 1 ? "comment" : "comments"}` : "Add a comment"}
        </button>

        {like.errorMessage || save.errorMessage ? (
          <p role="alert" className="text-[13px] text-destructive">
            {like.errorMessage ?? save.errorMessage}
          </p>
        ) : null}
      </div>

      {commentsOpen ? (
        <div className="mt-3 px-3 md:px-1">
          <CommentsSection contentType={item.item_type} contentId={item.item_id} itemKey={itemKey} commentCount={card.comment_count} canModerate={item.is_owner} />
        </div>
      ) : null}

      <ShareDialog
        target={shareOpen ? { contentType: item.item_type, contentId: item.item_id, businessId: item.business_id, authorName: item.business_name } : null}
        onClose={() => setShareOpen(false)}
      />
      <LikersDialog open={likersOpen} onClose={() => setLikersOpen(false)} contentType={item.item_type} contentId={item.item_id} count={card.like_count} />
    </li>
  );
}
