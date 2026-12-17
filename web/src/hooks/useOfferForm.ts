"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { createOffer, fetchOfferById, updateOffer, type OfferType } from "@/lib/api/services/offers.service";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";

export const OFFER_TYPES: { value: OfferType; label: string }[] = [
  { value: "promotion", label: "Promotion" },
  { value: "discount", label: "Discount" },
  { value: "flash_sale", label: "Flash Sale" },
];

export interface OfferValues {
  title: string;
  description: string;
  offerType: OfferType;
  discount: string;
  startDate: string; // yyyy-mm-dd, the viewer's own calendar day
  endDate: string;
  terms: string;
  maxRedemptions: string;
  originalPrice: string;
  tags: string;
  promoCode: string;
  isHot: boolean;
  isActive: boolean;
  imageUrl: string | null;
}

export type OfferErrors = Partial<Record<"title" | "description" | "discount" | "startDate" | "endDate" | "maxRedemptions" | "originalPrice", string>>;

const EMPTY: OfferValues = {
  title: "", description: "", offerType: "promotion", discount: "", startDate: "", endDate: "", terms: "",
  maxRedemptions: "", originalPrice: "", tags: "", promoCode: "", isHot: false, isActive: true, imageUrl: null,
};

const pad = (n: number) => String(n).padStart(2, "0");
// "2026-12-20T00:00:00.000Z" -> the viewer's local day "2026-12-20" (for the date boxes)
function toLocalDay(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// The offer starts at the beginning of the first day and ends at the end of the last day, local time.
const startIso = (day: string) => new Date(`${day}T00:00:00`).toISOString();
const endIso = (day: string) => new Date(`${day}T23:59:59`).toISOString();

// Everything behind "Create Offer" (the Offer tab of app/create-post.tsx) and "Edit Offer" (app/edit-offer/[id].tsx).
export function useOfferForm(mode: "create" | "edit", offerId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";

  const existing = useQuery({
    queryKey: ["offer-to-edit", offerId],
    queryFn: () => fetchOfferById(offerId as string),
    enabled: mode === "edit" && Boolean(user) && isBusiness && Boolean(offerId),
    staleTime: 0,
    retry: false,
  });
  const o = existing.data ?? null;
  const base: OfferValues = o
    ? {
        title: o.title,
        description: o.description ?? "",
        offerType: o.offer_type ?? "promotion",
        discount: o.discount_value != null ? String(o.discount_value) : "",
        startDate: toLocalDay(o.starts_at),
        endDate: toLocalDay(o.expires_at),
        terms: o.terms ?? "",
        maxRedemptions: o.max_redemptions != null ? String(o.max_redemptions) : "",
        originalPrice: o.original_price != null ? String(o.original_price) : "",
        tags: (o.tags ?? []).join(", "),
        promoCode: o.promo_code ?? "",
        isHot: o.is_hot,
        isActive: o.effective_status !== "disabled",
        imageUrl: o.image_url,
      }
    : EMPTY;

  const [edits, setEdits] = useState<Partial<OfferValues>>({});
  const v: OfferValues = { ...base, ...edits };
  const [errors, setErrors] = useState<OfferErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && !isBusiness) router.replace("/feed");
  }, [authLoading, user, isBusiness, router]);

  function set<K extends keyof OfferValues>(key: K, value: OfferValues[K]) {
    setEdits((e) => ({ ...e, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, ...(key === "startDate" ? { endDate: undefined } : {}) }));
    setSubmitError(null);
  }

  function validate(): OfferErrors {
    const e: OfferErrors = {};
    const title = v.title.trim();
    const desc = v.description.trim();
    const minTitle = mode === "edit" ? 5 : 3;
    if (!title) e.title = mode === "edit" ? "Offer title is required" : "Title is required";
    else if (title.length < minTitle) e.title = `Title must be at least ${minTitle} characters`;
    if (!desc) e.description = "Description is required";
    else if (mode === "edit" && desc.length < 10) e.description = "Description must be at least 10 characters";
    if (v.offerType === "discount") {
      const n = Number(v.discount);
      if (!v.discount.trim()) e.discount = "Discount percentage is required";
      else if (!Number.isInteger(n) || n < 1 || n > 100) e.discount = "Enter a whole number between 1 and 100";
    }
    if (!v.startDate) e.startDate = "Start date is required";
    if (!v.endDate) e.endDate = "End date is required";
    else if (v.startDate && v.endDate < v.startDate) e.endDate = "End date must be after start date";
    if (v.maxRedemptions.trim() && (!/^\d+$/.test(v.maxRedemptions.trim()) || Number(v.maxRedemptions) < 1)) e.maxRedemptions = "Enter a whole number of 1 or more";
    if (v.originalPrice.trim() && (Number.isNaN(Number(v.originalPrice)) || Number(v.originalPrice) < 0)) e.originalPrice = "Enter a price of 0 or more";
    return e;
  }

  async function save() {
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    let id = createdId ?? offerId ?? null;
    try {
      const fields = {
        title: v.title.trim(),
        description: v.description.trim(),
        offer_type: v.offerType,
        discount_type: v.offerType === "discount" ? ("percent" as const) : null,
        discount_value: v.offerType === "discount" ? Number(v.discount) : null,
        original_price: v.originalPrice.trim() ? Number(v.originalPrice) : null,
        terms: v.terms.trim() || null,
        max_redemptions: v.maxRedemptions.trim() ? Number(v.maxRedemptions) : null,
        starts_at: startIso(v.startDate),
        expires_at: endIso(v.endDate),
        status: v.isActive ? ("active" as const) : ("disabled" as const),
        tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
        is_hot: v.isHot,
        promo_code: v.promoCode.trim() || null,
      };
      if (mode === "create" && !id) {
        const offer = await createOffer(fields);
        id = offer.id;
        setCreatedId(offer.id);
        // The server overwrites every field an update leaves out (dates, discount ...), so the picture goes with all of them.
        if (v.imageUrl) await updateOffer(id, { ...fields, image_url: v.imageUrl });
      } else if (id) {
        await updateOffer(id, { ...fields, image_url: v.imageUrl });
      }
      for (const key of ["offer", "offer-to-edit", "business-summary", "business-content", "business-offers", "feed"]) {
        await queryClient.invalidateQueries({ queryKey: [key] });
      }
      queueWelcomeToast(mode === "create" ? `"${v.title.trim()}" is now live for your subscribers.` : "Offer updated successfully");
      router.replace("/business/content?tab=offers");
    } catch (err) {
      setSaving(false);
      if (mode === "create" && id) setSubmitError(`Your offer was created, but its photo could not be added: ${toPlainMessage(err, "please try again")}. Press Create Offer again to retry.`);
      else setSubmitError(toPlainMessage(err, mode === "create" ? "Failed to create your offer. Please try again." : "Failed to update offer"));
    }
  }

  return {
    v, set, errors, submitError, saving, save,
    isBusiness,
    isLoading: authLoading || !user || (isBusiness && mode === "edit" && existing.isPending),
    loadError: mode === "edit" && existing.isError ? toPlainMessage(existing.error, "Offer not found.") : null,
    retry: () => existing.refetch(),
    saveLabel: mode === "create" ? "Create Offer" : "Save Changes",
  };
}
