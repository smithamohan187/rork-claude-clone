"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Coins, Gift, Loader2, Package, Pencil, Percent, Plus, Share2, Star, Trash2, Users, X } from "lucide-react";
import { useRewardConfig } from "@/hooks/useRewardConfig";
import { useToast } from "@/hooks/useToast";
import type { Prize, PrizeType } from "@/lib/api/services/rewardConfig.service";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";

const INPUT =
  "h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";
const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const ACTION = "flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

const PRIZE_TYPES: { value: PrizeType; label: string; icon: typeof Percent }[] = [
  { value: "discount", label: "Discount", icon: Percent },
  { value: "free_item", label: "Free Item", icon: Package },
  { value: "perk", label: "Perk", icon: Star },
];
const typeOf = (t: PrizeType) => PRIZE_TYPES.find((x) => x.value === t) ?? PRIZE_TYPES[2];

const digits = (s: string) => s.replace(/[^0-9]/g, "");

// The add / edit prize window.
function PrizeDialog({ prize, saving, onSave, onClose }: { prize: Prize | null; saving: boolean; onSave: (f: { name: string; description: string; type: PrizeType; points: string; stock: string }) => Promise<string | null>; onClose: () => void }) {
  const [name, setName] = useState(prize?.name ?? "");
  const [description, setDescription] = useState(prize?.description ?? "");
  const [type, setType] = useState<PrizeType>(prize?.type ?? "discount");
  const [points, setPoints] = useState(prize ? String(prize.points_required) : "");
  const [stock, setStock] = useState(prize?.quantity_available != null ? String(prize.quantity_available) : "");
  const [errors, setErrors] = useState<{ name?: string; points?: string; submit?: string }>({});
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameInput.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    const e: typeof errors = {};
    if (!name.trim()) e.name = "Please enter a prize name.";
    if (!points || Number(points) < 1) e.points = "Please enter the required points.";
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const failed = await onSave({ name, description, type, points, stock });
    if (failed) setErrors({ submit: failed });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="prize-title" className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-t-[24px] bg-white p-6 shadow-xl sm:rounded-[24px]">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="prize-title" className="text-[20px] font-bold">{prize ? "Edit Prize" : "Add New Prize"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-10 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"><X size={18} aria-hidden /></button>
        </div>
        <form noValidate onSubmit={(ev) => { ev.preventDefault(); void submit(); }} className="flex flex-col gap-4">
          <div>
            <label htmlFor="pz-name" className="mb-1 block text-[13px] font-semibold">Prize name</label>
            <input ref={nameInput} id="pz-name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} placeholder="e.g. Free Dessert" aria-invalid={errors.name ? true : undefined} className={INPUT} />
            {errors.name ? <p role="alert" className="mt-1 text-[13px] text-destructive">{errors.name}</p> : null}
          </div>
          <div>
            <label htmlFor="pz-desc" className="mb-1 block text-[13px] font-semibold">Description</label>
            <textarea id="pz-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description for members" className={`${INPUT} h-auto resize-y py-2.5`} />
          </div>
          <div>
            <p id="pz-type" className="mb-1 text-[13px] font-semibold">Reward type</p>
            <div role="radiogroup" aria-labelledby="pz-type" className="grid grid-cols-3 gap-2">
              {PRIZE_TYPES.map((t) => {
                const selected = type === t.value;
                return (
                  <button key={t.value} type="button" role="radio" aria-checked={selected} onClick={() => setType(t.value)} className={`flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-2 text-[13px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "border-brand-dark bg-light-green text-brand-dark" : "border-hairline bg-white hover:bg-input-fill"}`}>
                    <t.icon size={16} aria-hidden /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pz-points" className="mb-1 block text-[13px] font-semibold">Required points</label>
              <input id="pz-points" inputMode="numeric" value={points} onChange={(e) => setPoints(digits(e.target.value))} placeholder="0" aria-invalid={errors.points ? true : undefined} className={INPUT} />
              {errors.points ? <p role="alert" className="mt-1 text-[13px] text-destructive">{errors.points}</p> : null}
            </div>
            <div>
              <label htmlFor="pz-stock" className="mb-1 block text-[13px] font-semibold">Stock limit (optional)</label>
              <input id="pz-stock" inputMode="numeric" value={stock} onChange={(e) => setStock(digits(e.target.value))} placeholder="Leave empty for unlimited" className={INPUT} />
            </div>
          </div>
          {errors.submit ? <p role="alert" className="rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{errors.submit}</p> : null}
          <div className="mt-1 flex flex-wrap justify-end gap-3">
            <button type="button" onClick={onClose} className="min-h-12 cursor-pointer rounded-full px-6 text-[15px] font-semibold text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40">Cancel</button>
            <button type="submit" disabled={saving} className="flex min-h-12 min-w-[160px] cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              {prize ? "Save Prize" : "Add Prize"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PrizeRow({ prize, busy, onEdit, onDelete }: { prize: Prize; busy: boolean; onEdit: () => void; onDelete: () => void }) {
  const t = typeOf(prize.type);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="rounded-2xl border border-hairline p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-light-green text-brand-dark"><t.icon size={18} /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[16px] font-bold break-words">{prize.name}</p>
            <span className="rounded-full bg-light-green px-2.5 py-0.5 text-[12px] font-semibold text-brand-dark">{t.label}</span>
          </div>
          {prize.description ? <p className="mt-0.5 line-clamp-2 text-[14px] break-words text-muted-foreground">{prize.description}</p> : null}
          <p className="mt-1 flex flex-wrap gap-x-4 text-[13px] text-muted-foreground">
            <span>{prize.points_required.toLocaleString()} pts</span>
            {prize.quantity_available != null ? <span>{prize.quantity_available} left</span> : null}
          </p>
        </div>
      </div>
      {confirming ? (
        <div role="alertdialog" aria-label={`Delete ${prize.name}`} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-error-tint p-3 text-[13px] text-destructive">
          <span className="mr-auto font-semibold">This prize will no longer appear to members. Existing redemptions are preserved.</span>
          <button type="button" onClick={() => setConfirming(false)} className={`${ACTION} text-muted-foreground hover:bg-white`}>Cancel</button>
          <button type="button" disabled={busy} onClick={onDelete} className={`${ACTION} bg-destructive text-white hover:bg-destructive/90`}>Delete</button>
        </div>
      ) : (
        <div className="mt-2 flex gap-1">
          <button type="button" onClick={onEdit} className={`${ACTION} text-brand-dark hover:bg-light-green`}><Pencil size={15} aria-hidden />Edit</button>
          <button type="button" disabled={busy} onClick={() => setConfirming(true)} className={`${ACTION} text-destructive hover:bg-error-tint`}><Trash2 size={15} aria-hidden />Delete</button>
        </div>
      )}
    </li>
  );
}

function Content() {
  const router = useRouter();
  const params = useSearchParams();
  const fromChecklist = params.get("returnTo") === "dashboard";
  const r = useRewardConfig();
  const toast = useToast();

  // The three point boxes: null = "show what is saved".
  const [welcomeEdit, setWelcomeEdit] = useState<string | null>(null);
  const [referralEdit, setReferralEdit] = useState<string | null>(null);
  const [shareEdit, setShareEdit] = useState<string | null>(null);
  const welcome = welcomeEdit ?? (r.config ? String(r.config.welcome_bonus_points) : "");
  const referral = referralEdit ?? (r.config ? String(r.config.referral_bonus_points) : "");
  const share = shareEdit ?? (r.config ? String(r.config.share_points) : "");
  const [configNote, setConfigNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [prizeError, setPrizeError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ prize: Prize | null } | null>(null);

  // Customers have no rewards to configure.
  useEffect(() => {
    if (!r.authLoading && !r.isLoading && !r.isBusiness) router.replace("/feed");
  }, [r.authLoading, r.isLoading, r.isBusiness, router]);

  function leaveToDashboard(message: string) {
    queueWelcomeToast(message);
    router.replace("/dashboard");
  }

  async function saveConfig() {
    setConfigNote(null);
    const w = Number(welcome || 0), rf = Number(referral || 0), s = Number(share || 0);
    if (w <= 0 && rf <= 0 && s <= 0) {
      setConfigNote({ kind: "error", text: "Enter at least one points value above before saving." });
      return;
    }
    try {
      await r.saveConfig({ welcome_bonus_points: w, referral_bonus_points: rf, share_points: s });
      if (r.prizes.length === 0) {
        setConfigNote({ kind: "ok", text: "Configuration saved. Don't forget to add at least one prize below — this step isn't complete until you do." });
      } else if (fromChecklist) {
        leaveToDashboard("Your reward program has been updated successfully.");
      } else {
        setConfigNote({ kind: "ok", text: "Configuration saved. Your reward program has been updated successfully." });
      }
    } catch (err) {
      setConfigNote({ kind: "error", text: toPlainMessage(err, "Failed to save configuration. Please try again.") });
    }
  }

  // Returns an error text, or null when saved (the window then closes).
  async function savePrize(f: { name: string; description: string; type: PrizeType; points: string; stock: string }): Promise<string | null> {
    const editing = dialog?.prize ?? null;
    const stock = f.stock.trim() ? Number(f.stock) : null;
    try {
      await r.savePrize(editing?.id ?? null, {
        name: f.name.trim(),
        description: f.description.trim() || null,
        type: f.type,
        points_required: Number(f.points),
        quantity_available: stock,
      });
    } catch (err) {
      return toPlainMessage(err, editing ? "Failed to update prize. Please try again." : "Failed to add prize. Please try again.");
    }
    const wasFirst = !editing && r.prizes.length === 0;
    setDialog(null);
    if (wasFirst && fromChecklist) leaveToDashboard(`"${f.name.trim()}" added. Your rewards are set up.`);
    else toast.show(editing ? "Prize updated" : "Prize added");
    return null;
  }

  async function deletePrize(p: Prize) {
    setPrizeError(null);
    try {
      await r.removePrize(p.id);
      toast.show(`"${p.name}" deleted`);
    } catch (err) {
      setPrizeError(toPlainMessage(err, "Failed to delete prize. Please try again."));
    }
  }

  let body;
  if (r.loadError) body = <SectionError message={r.loadError} onRetry={r.retry} />;
  else if (r.isLoading || !r.isBusiness) body = <SectionLoading label="Loading your rewards" />;
  else if (!r.hasBusiness) body = <EmptyBox title="You don't have a business yet" hint="Create your business first, then come back to set up its rewards." />;
  else {
    const points: { id: string; label: string; hint: string; icon: typeof Users; value: string; set: (v: string) => void }[] = [
      { id: "rc-welcome", label: "Welcome Points", hint: "Points awarded when a customer subscribes", icon: Users, value: welcome, set: (v) => setWelcomeEdit(digits(v)) },
      { id: "rc-referral", label: "Referral Points", hint: "Points when a customer refers a friend", icon: Share2, value: referral, set: (v) => setReferralEdit(digits(v)) },
      { id: "rc-share", label: "Sharing Points", hint: "Points when a customer shares an offer", icon: Share2, value: share, set: (v) => setShareEdit(digits(v)) },
    ];
    body = (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="rc-points">
          <div className="mb-4 flex items-center gap-3">
            <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-light-green text-brand-dark"><Coins size={18} /></span>
            <div>
              <h2 id="rc-points" className="text-[17px] font-bold">Points Setup</h2>
              <p className="text-[13px] text-muted-foreground">Define how members earn points</p>
            </div>
          </div>
          <form noValidate onSubmit={(e) => { e.preventDefault(); void saveConfig(); }} className="flex flex-col gap-4">
            {points.map((p) => (
              <div key={p.id}>
                <label htmlFor={p.id} className="mb-0.5 flex items-center gap-1.5 text-[14px] font-semibold"><p.icon size={14} aria-hidden />{p.label}</label>
                <p className="mb-1 text-[12px] text-muted-foreground">{p.hint}</p>
                <div className="relative">
                  <input id={p.id} inputMode="numeric" value={p.value} onChange={(e) => p.set(e.target.value)} className={`${INPUT} pr-12`} />
                  <span aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] text-muted-foreground">pts</span>
                </div>
              </div>
            ))}
            {configNote ? <p role={configNote.kind === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-[14px] ${configNote.kind === "error" ? "bg-error-tint text-destructive" : "bg-light-green text-brand-dark"}`}>{configNote.text}</p> : null}
            <button type="submit" disabled={r.savingConfig} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-[15px] font-bold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60">
              {r.savingConfig ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              Save Configuration
            </button>
          </form>
        </section>

        <section className={CARD} aria-labelledby="rc-catalog">
          <div className="mb-4 flex items-center gap-3">
            <span aria-hidden className="flex size-10 items-center justify-center rounded-xl bg-light-green text-brand-dark"><Gift size={18} /></span>
            <div className="mr-auto">
              <h2 id="rc-catalog" className="text-[17px] font-bold">Rewards Catalog</h2>
              <p className="text-[13px] text-muted-foreground">{r.prizes.length} active prize{r.prizes.length === 1 ? "" : "s"}</p>
            </div>
            <button type="button" onClick={() => setDialog({ prize: null })} className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-brand-dark px-5 text-[14px] font-bold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40">
              <Plus size={16} aria-hidden /> Add Prize
            </button>
          </div>
          {prizeError ? <p role="alert" className="mb-3 rounded-xl bg-error-tint px-4 py-3 text-[14px] text-destructive">{prizeError}</p> : null}
          {r.prizes.length === 0 ? (
            <p className="rounded-xl bg-input-fill px-4 py-3 text-[14px] text-muted-foreground">No prizes yet. Add at least one prize — members redeem their points for these.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {r.prizes.map((p) => (
                <PrizeRow key={p.id} prize={p} busy={r.removingId === p.id} onEdit={() => setDialog({ prize: p })} onDelete={() => deletePrize(p)} />
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" aria-label="Back to your dashboard" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40">
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Reward Configuration</h1>
          <p className="text-[13px] text-muted-foreground">Points &amp; prizes</p>
        </div>
      </div>
      {body}
      {dialog ? <PrizeDialog key={dialog.prize?.id ?? "new"} prize={dialog.prize} saving={r.savingPrize} onSave={savePrize} onClose={() => setDialog(null)} /> : null}
      {toast.message ? <div role="status" className="fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 rounded-xl bg-[#262626] px-5 py-3 text-[14px] text-white shadow-lg">{toast.message}</div> : null}
    </main>
  );
}

// "Reward Configuration" (web version of app/reward-configuration.tsx): how customers earn points and what they can redeem them for.
export function RewardConfigView() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Content />
    </Suspense>
  );
}
