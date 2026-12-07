"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Gift, X, Zap } from "lucide-react";
import { useRedeem } from "@/hooks/useRedeem";
import { useCoupons } from "@/hooks/useCoupons";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import type { RedeemableReward } from "@/lib/api/services/coupons.service";
import { REWARD_ICON } from "./couponParts";

export interface RedeemTarget {
  businessId: string;
  businessName: string;
  points: number;
}

// Pop-up for redeeming a reward (web version of the app's Redeem sheet): step 1 picks a reward,
// step 2 asks "Ready to redeem?", then the points are spent and the new coupon opens.
export function RedeemDialog({ target, onClose }: { target: RedeemTarget | null; onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const open = target !== null;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const r = useRedeem(target?.businessId ?? null, open);
  // The coupons list is used to reopen a coupon that is still running for the same reward (as the app does).
  const coupons = useCoupons(open);

  // Open or close the native dialog; start from step 1 every time.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    setSelectedId(null);
    setConfirming(false);
    r.clearRedeemError();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the pop-up opening or closing
  }, [open, target?.businessId]);

  const selected: RedeemableReward | undefined = r.rewards.find((x) => x.id === selectedId);
  // The balance on screen comes from the reward list (it knows who can afford what); the card's own number is the fallback.
  const points = target?.points ?? 0;

  // Closes the pop-up unless a redeem is running.
  function handleClose() {
    if (!r.isRedeeming) onClose();
  }

  // Step 2 -> spend the points. A coupon already running for this reward is opened instead of buying another.
  async function handleConfirm() {
    if (!selected || !target || r.isRedeeming) return;
    const existing = coupons.coupons.find(
      (c) => c.rewardId === selected.id && c.status === "active" && c.expiresAt > Date.now(),
    );
    if (existing) {
      onClose();
      router.push(`/coupon/${existing.id}`);
      return;
    }
    try {
      const result = await r.redeem(selected.id);
      onClose();
      router.push(`/coupon/${result.couponId}`);
    } catch {
      // The plain-words message is shown in the pop-up (redeemError).
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      onCancel={(e) => {
        if (r.isRedeeming) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === ref.current) handleClose();
      }}
      aria-label="Redeem rewards"
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-[20px] bg-white p-0 shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/40"
    >
      {open && !confirming ? (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
            <div className="min-w-0">
              <h2 className="text-[20px] font-bold text-foreground">Redeem Rewards</h2>
              <p className="truncate text-[14px] text-muted-foreground">{target.businessName}</p>
              <p className="mt-1 flex items-center gap-1 text-[13px] font-semibold text-brand-dark">
                <Zap size={13} aria-hidden />
                You have {points.toLocaleString()} pts here
              </p>
            </div>
            <CloseButton onClick={handleClose} />
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {r.isLoading ? (
              <div role="status" aria-label="Loading rewards" className="flex animate-pulse flex-col gap-3">
                {[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-input-fill" />)}
              </div>
            ) : r.errorMessage ? (
              <SectionError message={r.errorMessage} onRetry={r.retry} />
            ) : r.rewards.length === 0 ? (
              <EmptyBox title="No rewards available yet" hint="This business has not added rewards you can redeem." />
            ) : (
              <ul role="radiogroup" aria-label="Rewards" className="flex flex-col gap-3">
                {r.rewards.map((reward) => (
                  <RewardOption
                    key={reward.id}
                    reward={reward}
                    selected={reward.id === selectedId}
                    onSelect={() => setSelectedId(reward.id)}
                  />
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-hairline px-5 py-4">
            <button
              type="button"
              disabled={!selected}
              onClick={() => setConfirming(true)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Gift size={16} aria-hidden />
              Generate Coupon
            </button>
          </div>
        </div>
      ) : null}

      {open && confirming && selected ? (
        <div className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto px-6 py-6 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-light-green text-brand-dark">
            <Clock size={32} aria-hidden />
          </span>
          <h2 className="text-[22px] font-bold text-foreground">Ready to redeem?</h2>
          <p className="text-[14px] font-semibold text-foreground">
            {selected.name} · {selected.pointsRequired.toLocaleString()} pts
          </p>
          <div className="flex flex-col gap-1 text-[14px] text-muted-foreground">
            <p>Your coupon will be active for 30 minutes only.</p>
            <p>The countdown starts the moment you confirm.</p>
            <p>Only redeem when you are at the store and ready to use it right now.</p>
          </div>
          <p className="rounded-xl bg-[#FEF3C7] px-4 py-3 text-[13px] font-semibold text-[#92400E]">
            {selected.pointsRequired.toLocaleString()} points will be deducted now. If the coupon expires or is not used, the points are not refunded.
          </p>
          {r.redeemError ? (
            <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] font-semibold text-destructive">
              {/insufficient/i.test(r.redeemError) ? "You do not have enough points for this reward yet." : r.redeemError}
            </p>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleConfirm}
              disabled={r.isRedeeming}
              className="flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full bg-brand-dark px-5 text-[15px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {r.isRedeeming ? "Redeeming..." : "Yes, I'm at the store - Redeem Now"}
            </button>
            <button
              type="button"
              onClick={() => {
                r.clearRedeemError();
                setConfirming(false);
              }}
              disabled={r.isRedeeming}
              className="flex min-h-12 cursor-pointer items-center justify-center rounded-full px-5 text-[15px] font-semibold text-muted-foreground outline-none transition hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40 disabled:opacity-60"
            >
              Not yet, go back
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

// Round close button in the pop-up header.
function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
    >
      <X size={20} aria-hidden />
    </button>
  );
}

// One reward in the list: tap to select it; rewards the customer cannot afford are greyed out.
function RewardOption({ reward, selected, onSelect }: { reward: RedeemableReward; selected: boolean; onSelect: () => void }) {
  const Icon = REWARD_ICON[reward.type] ?? REWARD_ICON.voucher;
  const disabled = !reward.affordable;
  return (
    <li>
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={onSelect}
        className={`flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 text-left outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed ${
          selected ? "border-brand-dark bg-light-green" : "border-hairline bg-white hover:bg-input-fill"
        } ${disabled ? "opacity-60" : ""}`}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-light-green text-brand-dark">
          <Icon size={20} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold text-foreground">{reward.name}</span>
          {reward.description ? <span className="line-clamp-2 text-[13px] text-muted-foreground">{reward.description}</span> : null}
          {disabled ? (
            <span className="mt-1 inline-block rounded-md bg-error-tint px-2 py-0.5 text-[11px] font-semibold text-destructive">
              Need {reward.pointsRequired.toLocaleString()} pts
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-[18px] font-extrabold text-foreground">{reward.pointsRequired.toLocaleString()}</span>
          <span className="text-[11px] text-muted-foreground">pts</span>
        </span>
        {selected ? <Check size={18} className="shrink-0 text-brand-dark" aria-hidden /> : null}
      </button>
    </li>
  );
}
