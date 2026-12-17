"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Upload, X } from "lucide-react";
import { useMediaLibrary } from "@/hooks/useMediaLibrary";
import { SectionLoading } from "@/components/business-profile/parts";

const PILL = "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-brand-dark/40 px-5 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60";

// The app's four stock photos.
const STOCK_PHOTOS = [
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1493770348161-369560ae357d?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&h=400&fit=crop",
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&h=400&fit=crop",
];

// Photo picking shared by posts, offers and events: upload, "My Uploads" library, optional stock photos, preview.
// A thumbnail button in the photo pickers.
function Thumb({ src, selected, onClick, onDelete, label }: { src: string; selected: boolean; onClick: () => void; onDelete?: () => void; label: string }) {
  return (
    <li className="relative">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        aria-label={label}
        className={`block aspect-[3/2] w-full cursor-pointer overflow-hidden rounded-xl outline-none ring-offset-2 focus-visible:ring-4 focus-visible:ring-primary/40 ${selected ? "ring-4 ring-brand-dark" : "ring-1 ring-hairline"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted or stock picture */}
        <img src={src} alt="" className="size-full object-cover" loading="lazy" />
        {selected ? (
          <span aria-hidden className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-white">
            <Check size={14} strokeWidth={3} />
          </span>
        ) : null}
      </button>
      {onDelete ? (
        <button type="button" onClick={onDelete} aria-label="Delete this photo from My Uploads" className="absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white outline-none hover:bg-black/80 focus-visible:ring-2 focus-visible:ring-white">
          <X size={14} aria-hidden />
        </button>
      ) : null}
    </li>
  );
}

// The photo part: upload from the computer, My Uploads library, stock photos, and the chosen picture's preview.
export function PhotoPicker({ imageUrl, onChoose, allowStock = true }: { imageUrl: string | null; onChoose: (url: string | null) => void; allowStock?: boolean }) {
  const lib = useMediaLibrary();
  const fileInput = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<"uploads" | "stock">("uploads");

  return (
    <div className="flex flex-col gap-4">
      {allowStock ? (
      <div role="tablist" aria-label="Where the photo comes from" className="flex gap-2">
        {(["uploads", "stock"] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={source === s} onClick={() => setSource(s)} className={`min-h-10 cursor-pointer rounded-full px-4 text-[14px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${source === s ? "bg-light-green text-brand-dark" : "bg-input-fill text-muted-foreground hover:bg-light-green/60"}`}>
            {s === "uploads" ? "Upload Photo" : "Stock Photos"}
          </button>
        ))}
      </div>
      ) : null}

      {source === "uploads" ? (
        <>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Choose a photo to upload"
            onChange={async (ev) => {
              const file = ev.target.files?.[0];
              ev.target.value = "";
              if (!file) return;
              const item = await lib.upload(file);
              if (item) onChoose(item.image_url);
            }}
          />
          <button type="button" disabled={lib.uploading} onClick={() => fileInput.current?.click()} className="flex min-h-[110px] w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-placeholder bg-input-fill text-muted-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-60">
            {lib.uploading ? <Loader2 size={22} className="animate-spin" aria-hidden /> : <Upload size={22} aria-hidden />}
            <span className="text-[14px] font-semibold text-foreground">{lib.uploading ? "Uploading…" : "Upload from your computer"}</span>
            <span className="text-[12px]">JPG, PNG or WebP, up to 10MB. Saved to your photo library.</span>
          </button>
          {lib.error ? <p role="alert" className="text-[13px] text-destructive">{lib.error}</p> : null}
          {lib.isLoading ? <SectionLoading label="Loading your photos" /> : null}
          {lib.items.length > 0 ? (
            <div>
              <p className="mb-2 text-[13px] font-semibold">My Uploads</p>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {lib.items.map((m) => (
                  <Thumb
                    key={m.id}
                    src={m.image_url}
                    selected={imageUrl === m.image_url}
                    label="Use this photo"
                    onClick={() => onChoose(imageUrl === m.image_url ? null : m.image_url)}
                    onDelete={async () => {
                      if (!window.confirm("Delete this photo from your library? This cannot be undone.")) return;
                      if (imageUrl === m.image_url) onChoose(null);
                      await lib.remove(m.id);
                    }}
                  />
                ))}
              </ul>
              {lib.hasMore ? (
                <button type="button" disabled={lib.isLoadingMore} onClick={lib.loadMore} className={`${PILL} mt-3`}>
                  {lib.isLoadingMore ? "Loading…" : "Show more photos"}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STOCK_PHOTOS.map((src) => (
            <Thumb key={src} src={src} selected={imageUrl === src} label="Use this stock photo" onClick={() => onChoose(imageUrl === src ? null : src)} />
          ))}
        </ul>
      )}

      {imageUrl ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- backend-hosted or stock picture */}
          <img src={imageUrl} alt="Your chosen photo" className="max-h-[320px] w-full rounded-2xl object-cover ring-1 ring-hairline" />
          <button type="button" onClick={() => onChoose(null)} className="absolute top-3 right-3 flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-black/65 px-4 text-[13px] font-semibold text-white outline-none hover:bg-black/80 focus-visible:ring-4 focus-visible:ring-white/60">
            <X size={14} aria-hidden /> Remove photo
          </button>
        </div>
      ) : null}
    </div>
  );
}

