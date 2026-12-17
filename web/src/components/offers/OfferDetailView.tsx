"use client";

import { useState } from "react";
import { Calendar, Check, ChevronDown, ChevronUp, Clock, Flame } from "lucide-react";
import { useOffer } from "@/hooks/useOffer";
import { useBusinessSummary } from "@/hooks/useBusinessSummary";
import { useSubscription } from "@/hooks/useSubscription";
import { useLike } from "@/hooks/useLike";
import { useSaveToggle } from "@/hooks/useSaveToggle";
import { toggleSaveOffer } from "@/lib/api/services/savedOffer.service";
import { formatDiscount } from "@/components/business-profile/format";
import { Panel } from "@/components/business-profile/parts";
import { BusinessStrip } from "@/components/detail/BusinessStrip";
import { CommentsSection } from "@/components/detail/CommentsSection";
import { BackButton, DetailHero, DetailNotAvailable, DetailShell, DetailSkeleton } from "@/components/detail/DetailParts";
import { CommentCountButton, LikeButton, SaveButton, ShareButton } from "@/components/detail/EngagementButtons";
import { ShareDialog } from "@/components/share/ShareDialog";
import { LikersDialog } from "@/components/detail/LikersDialog";
import { formatDay, formatMoney, getCountdown } from "@/lib/contentFormat";

const TYPE_LABELS: Record<string, string> = { promotion: "Promotion", discount: "Discount", flash_sale: "Flash Sale" };
const TYPE_COLORS: Record<string, string> = { promotion: "bg-brand-dark", discount: "bg-[#14B8A6]", flash_sale: "bg-destructive" };

// Offer page (web version of app/view-offer.tsx): the picture and details on the left, the business,
// price, dates and Subscribe on the right (under the details on phones), then likes and comments.
// Not on the web yet: the "shared with you by" banner and the share buttons (see PORTING.md).
export function OfferDetailView({ id }: { id: string }) {
  const { offer, itemKey, isLoading, errorMessage, retry } = useOffer(id);
  const { business } = useBusinessSummary(offer?.business_id);
  const sub = useSubscription(offer?.business_id ?? "", Boolean(offer) && !offer?.is_owner);
  const like = useLike("offer", id, itemKey);
  const save = useSaveToggle(itemKey, () => toggleSaveOffer(id));
  const [showTerms, setShowTerms] = useState(false);
  const [likersOpen, setLikersOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  if (isLoading) return <DetailSkeleton />;

  if (errorMessage || !offer) {
    // A missing offer, or an address that is not an offer id at all, is "not available" (no technical text shown).
    const notFound = /not found|invalid input/i.test(errorMessage ?? "");
    return (
      <DetailNotAvailable
        title="Offer not available"
        hint="This offer may have been removed or is no longer accessible."
        message={notFound ? null : errorMessage}
        onRetry={retry}
        backHref="/businesses"
        backLabel="Go back"
      />
    );
  }

  const countdown = getCountdown(offer.expires_at);
  const ended = offer.effective_status !== "active" || countdown.expired;
  const typeKey = offer.offer_type ?? "";
  const hasPercent = offer.discount_type === "percent" && offer.discount_value;
  const discounted =
    offer.original_price !== null && hasPercent ? offer.original_price * (1 - Number(offer.discount_value) / 100) : null;

  return (
    <DetailShell>
      <BackButton fallbackHref={`/business-profile/${offer.business_id}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr] lg:items-start">
        {/* Picture and title */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1">
          <DetailHero src={offer.image_url} alt={offer.title}>
            {TYPE_LABELS[typeKey] ? (
              <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold tracking-wide text-white ${TYPE_COLORS[typeKey]}`}>{TYPE_LABELS[typeKey]}</span>
            ) : null}
            {hasPercent ? (
              <span className="rounded-full bg-black/70 px-3 py-1.5 text-[13px] font-extrabold tracking-wide text-white">{offer.discount_value}% OFF</span>
            ) : null}
          </DetailHero>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 flex-1 text-[26px] leading-tight font-bold break-words text-foreground sm:text-[30px]">{offer.title}</h1>
            {offer.is_hot ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-3 py-1 text-[13px] font-bold text-[#E8590C]">
                <Flame size={14} aria-hidden />
                Hot
              </span>
            ) : null}
          </div>
        </div>

        {/* Facts and Subscribe: right column on desktop, under the title on phones */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Panel title="About this offer">
            {business ? <BusinessStrip business={business} /> : <div className="h-12 animate-pulse rounded-xl bg-input-fill" aria-hidden />}

            <div className="mt-4 flex flex-col gap-3 border-t border-hairline pt-4">
              {offer.discount_type && offer.discount_type !== "percent" ? (
                <span className="self-start rounded-lg bg-brand-dark px-2.5 py-1 text-[13px] font-bold text-white">{formatDiscount(offer)}</span>
              ) : null}

              {offer.original_price !== null ? (
                <p className="flex items-baseline gap-3">
                  <span className={`text-[16px] ${discounted !== null ? "text-placeholder line-through" : "font-bold text-foreground"}`}>
                    {formatMoney(offer.original_price)}
                  </span>
                  {discounted !== null ? <span className="text-[22px] font-extrabold text-brand-dark">{formatMoney(discounted)}</span> : null}
                </p>
              ) : null}

              {offer.promo_code ? (
                <p className="self-start rounded-lg bg-[#E1F5EE] px-3 py-1.5 text-[13px] font-bold text-[#0F6E56]">Code: {offer.promo_code}</p>
              ) : null}

              <p className="flex items-start gap-2 text-[14px] font-medium text-foreground">
                <Calendar size={16} className="mt-0.5 shrink-0 text-brand-dark" aria-hidden />
                <span>
                  Valid: {formatDay(offer.starts_at)} - {formatDay(offer.expires_at)}
                </span>
              </p>

              {!ended ? (
                <p className={`flex items-center gap-2 text-[14px] font-semibold ${countdown.soon ? "text-destructive" : "text-muted-foreground"}`}>
                  <Clock size={15} aria-hidden />
                  {countdown.label}
                </p>
              ) : null}
              {!ended && countdown.soon ? (
                <p className="rounded-xl bg-error-tint px-3 py-2.5 text-[14px] font-bold text-destructive">Expiring soon!</p>
              ) : null}
              {ended ? (
                <p role="status" className="rounded-xl bg-destructive px-3 py-3 text-center text-[14px] font-bold text-white">
                  This offer has ended
                </p>
              ) : null}
            </div>

            {/* Subscribe (like the app: not for the owner) */}
            <div className="mt-4 border-t border-hairline pt-4">
              {offer.is_owner ? (
                <p className="rounded-xl bg-input-fill p-3 text-[13px] text-muted-foreground">
                  This is your offer. Editing and enabling or disabling offers are done in the TouchPoints app for now.
                </p>
              ) : sub.statusLoading ? (
                <div className="h-11 animate-pulse rounded-full bg-input-fill" aria-label="Checking your subscription" />
              ) : sub.isSubscribed ? (
                <p className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-light-green px-5 text-[15px] font-bold text-brand-dark">
                  <Check size={16} aria-hidden /> You are subscribed
                </p>
              ) : (
                <div className="rounded-xl bg-light-green p-4">
                  <p className="text-[14px] font-medium text-foreground">
                    Subscribe to {business?.name ?? "this business"} to earn rewards on this offer
                  </p>
                  <button
                    type="button"
                    onClick={sub.subscribe}
                    disabled={sub.isToggling || ended}
                    className="mt-3 min-h-11 w-full cursor-pointer rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sub.isToggling ? "Subscribing..." : "Subscribe Now"}
                  </button>
                </div>
              )}
              {sub.errorMessage ? (
                <p role="alert" className="mt-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                  {sub.errorMessage}
                </p>
              ) : null}
            </div>
          </Panel>
        </aside>

        {/* Description, tags, terms, likes and comments */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-2">
          {offer.description ? <p className="text-[16px] leading-relaxed break-words whitespace-pre-wrap text-foreground/90">{offer.description}</p> : null}

          {offer.tags.length > 0 ? (
            <ul className="flex flex-wrap gap-2" aria-label="Tags">
              {offer.tags.map((tag) => (
                <li key={tag} className="rounded-full bg-[#F3F4F6] px-3 py-1 text-[13px] font-semibold break-all text-[#4B5563]">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LikeButton
                liked={offer.liked_by_me}
                count={offer.like_count}
                disabled={offer.is_owner || like.isBusy}
                onToggle={like.toggle}
                onShowLikers={() => setLikersOpen(true)}
              />
              <CommentCountButton count={offer.comment_count} onClick={() => document.getElementById("comments")?.scrollIntoView({ behavior: "smooth" })} />
              <ShareButton onClick={() => setShareOpen(true)} />
              <span className="ml-auto">
                <SaveButton saved={offer.is_saved} busy={save.isBusy} onToggle={save.toggle} />
              </span>
            </div>
            {like.errorMessage || save.errorMessage ? (
              <p role="alert" className="mt-3 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
                {like.errorMessage ?? save.errorMessage}
              </p>
            ) : null}
          </div>

          <div className="border-y border-hairline">
            <button
              type="button"
              onClick={() => setShowTerms((v) => !v)}
              aria-expanded={showTerms}
              aria-controls="offer-terms"
              className="flex min-h-12 w-full cursor-pointer items-center justify-between text-[15px] font-semibold text-foreground outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              Terms &amp; Conditions
              {showTerms ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
            </button>
            {showTerms ? (
              <p id="offer-terms" className="pb-4 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">
                {offer.terms?.trim() ||
                  "Standard terms apply. Offer cannot be combined with other promotions. Subject to availability and change without notice."}
              </p>
            ) : null}
          </div>

          <CommentsSection contentType="offer" contentId={id} itemKey={itemKey} commentCount={offer.comment_count} canModerate={offer.is_owner} />
        </div>
      </div>

      <ShareDialog
        target={shareOpen ? { contentType: "offer", contentId: id, businessId: offer.business_id, authorName: business?.name ?? "" } : null}
        onClose={() => setShareOpen(false)}
      />
      <LikersDialog open={likersOpen} onClose={() => setLikersOpen(false)} contentType="offer" contentId={id} count={offer.like_count} />
    </DetailShell>
  );
}
