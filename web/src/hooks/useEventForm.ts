"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { createEvent, fetchEventById, updateEvent, type EventCategory, type EventType } from "@/lib/api/services/events.service";
import { toPlainMessage } from "@/lib/errors";
import { queueWelcomeToast } from "@/lib/welcomeToast";

export const EVENT_CATEGORIES: { value: EventCategory; label: string; emoji: string }[] = [
  { value: "food", label: "Food & Drink", emoji: "🍽️" },
  { value: "fitness", label: "Fitness", emoji: "💪" },
  { value: "music", label: "Music", emoji: "🎵" },
  { value: "art", label: "Art & Culture", emoji: "🎨" },
  { value: "community", label: "Community", emoji: "🤝" },
  { value: "wellness", label: "Wellness", emoji: "🧘" },
  { value: "market", label: "Market", emoji: "🛍️" },
  { value: "nightlife", label: "Nightlife", emoji: "🌙" },
];
export const EVENT_TYPES: EventType[] = ["In Person", "Online", "Hybrid"];

export interface EventValues {
  title: string;
  description: string;
  location: string;
  startsAt: string; // "yyyy-mm-ddThh:mm" in the visitor's own time
  endsAt: string;
  category: EventCategory;
  eventType: EventType;
  isFree: boolean;
  price: string;
  isHot: boolean;
  tags: string;
  imageUrl: string | null;
}
export type EventErrors = Partial<Record<"title" | "startsAt" | "endsAt", string>>;

const EMPTY: EventValues = { title: "", description: "", location: "", startsAt: "", endsAt: "", category: "community", eventType: "In Person", isFree: true, price: "", isHot: false, tags: "", imageUrl: null };

const pad = (n: number) => String(n).padStart(2, "0");
// An ISO time -> what a datetime box shows ("2026-12-20T18:30"), in the visitor's own time.
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Everything behind "Create Event" (the Event tab of app/create-post.tsx) and "Edit Event" (app/edit-event/[id].tsx).
export function useEventForm(mode: "create" | "edit", eventId?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";

  const existing = useQuery({
    queryKey: ["event-to-edit", eventId],
    queryFn: () => fetchEventById(eventId as string),
    enabled: mode === "edit" && Boolean(user) && isBusiness && Boolean(eventId),
    staleTime: 0,
    retry: false,
  });
  const ev = existing.data ?? null;
  const base: EventValues = ev
    ? {
        title: ev.title,
        description: ev.description ?? "",
        location: ev.location ?? "",
        startsAt: toLocalInput(ev.starts_at),
        endsAt: toLocalInput(ev.ends_at),
        category: ev.category ?? "community",
        eventType: ev.event_type ?? "In Person",
        isFree: ev.is_free,
        price: ev.price ?? "",
        isHot: ev.is_hot,
        tags: (ev.tags ?? []).join(", "),
        imageUrl: ev.image_url,
      }
    : EMPTY;

  const [edits, setEdits] = useState<Partial<EventValues>>({});
  const v: EventValues = { ...base, ...edits };
  const [errors, setErrors] = useState<EventErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && !isBusiness) router.replace("/feed");
  }, [authLoading, user, isBusiness, router]);

  function set<K extends keyof EventValues>(key: K, value: EventValues[K]) {
    setEdits((e) => ({ ...e, [key]: value }));
    setErrors((e) => ({ ...e, ...(key === "title" ? { title: undefined } : {}), ...(key === "startsAt" ? { startsAt: undefined, endsAt: undefined } : {}), ...(key === "endsAt" ? { endsAt: undefined } : {}) }));
    setSubmitError(null);
  }

  function validate(): EventErrors {
    const e: EventErrors = {};
    if (!v.title.trim()) e.title = "Event title is required";
    if (!v.startsAt) e.startsAt = "Event date is required";
    if (v.startsAt && v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt)) e.endsAt = "End date must be after start date";
    return e;
  }

  async function save() {
    setSubmitError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSaving(true);
    let id = createdId ?? eventId ?? null;
    try {
      // Everything is sent on every save, so nothing can be blanked by an update that leaves a field out.
      const fields = {
        title: v.title.trim(),
        description: v.description.trim() || null,
        location: v.location.trim() || null,
        starts_at: new Date(v.startsAt).toISOString(),
        ends_at: v.endsAt ? new Date(v.endsAt).toISOString() : null,
        event_type: v.eventType,
        category: v.category,
        is_free: v.isFree,
        price: v.isFree ? null : v.price.trim() || null,
        tags: v.tags.split(",").map((t) => t.trim()).filter(Boolean),
        is_hot: v.isHot,
      };
      if (mode === "create" && !id) {
        const event = await createEvent(fields);
        id = event.id;
        setCreatedId(event.id);
        if (v.imageUrl) await updateEvent(id, { ...fields, image_url: v.imageUrl });
      } else if (id) {
        await updateEvent(id, { ...fields, image_url: v.imageUrl });
      }
      for (const key of ["event", "event-to-edit", "business-summary", "business-content", "business-events", "feed"]) {
        await queryClient.invalidateQueries({ queryKey: [key] });
      }
      queueWelcomeToast(mode === "create" ? `"${v.title.trim()}" will now appear on the community newsfeed.` : "Event updated successfully");
      router.replace("/business/content?tab=events");
    } catch (err) {
      setSaving(false);
      if (mode === "create" && id) setSubmitError(`Your event was created, but its photo could not be added: ${toPlainMessage(err, "please try again")}. Press Create Event again to retry.`);
      else setSubmitError(toPlainMessage(err, mode === "create" ? "Failed to create your event. Please try again." : "Failed to update event"));
    }
  }

  return {
    v, set, errors, submitError, saving, save, isBusiness,
    isLoading: authLoading || !user || (isBusiness && mode === "edit" && existing.isPending),
    loadError: mode === "edit" && existing.isError ? toPlainMessage(existing.error, "Event not found.") : null,
    retry: () => existing.refetch(),
    saveLabel: mode === "create" ? "Create Event" : "Save Changes",
  };
}
