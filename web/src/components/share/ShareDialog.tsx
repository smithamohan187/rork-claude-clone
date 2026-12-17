"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, Mail, Share2, X } from "lucide-react";
import { SectionLoading } from "@/components/business-profile/parts";
import { copyText } from "@/lib/clipboard";
import { createShareLinks, logShare, type ShareChannel, type ShareContentType } from "@/lib/api/services/share.service";
import { toPlainMessage } from "@/lib/errors";
import { ShareEmailPanel } from "./ShareEmailPanel";

// What is being shared. `authorName` is the business's name (used in the message).
export interface ShareTarget {
  contentType: ShareContentType;
  contentId: string;
  businessId: string;
  authorName: string;
}

const TILE =
  "flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-input-fill px-2 py-3 text-[13px] font-semibold text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40";

// The round coloured badge of a channel (letters stand in for the brand logos).
function Badge({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span aria-hidden style={{ backgroundColor: color }} className="flex size-10 items-center justify-center rounded-full text-[17px] font-extrabold text-white">
      {children}
    </span>
  );
}

// The inside of the window. It only exists while the window is open, so every opening makes a fresh link.
function ShareBody({ target }: { target: ShareTarget }) {
  const { contentType, contentId, businessId } = target;
  const [link, setLink] = useState<{ status: "loading" | "ready" | "failed"; url: string; error?: string }>({ status: "loading", url: "" });
  const [view, setView] = useState<"channels" | "email">("channels");
  const [note, setNote] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);

  // One tracked link for the social channels (the same as the app: made when the window opens).
  useEffect(() => {
    let active = true;
    createShareLinks({ content_type: contentType, content_id: contentId, business_id: businessId })
      .then(([first]) => active && setLink({ status: "ready", url: first.url }))
      .catch((err) => active && setLink({ status: "failed", url: "", error: toPlainMessage(err, "Could not create your share link.") }));
    return () => {
      active = false;
    };
  }, [contentType, contentId, businessId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser feature once after loading
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  function retry() {
    setLink({ status: "loading", url: "" });
    createShareLinks({ content_type: contentType, content_id: contentId, business_id: businessId })
      .then(([first]) => setLink({ status: "ready", url: first.url }))
      .catch((err) => setLink({ status: "failed", url: "", error: toPlainMessage(err, "Could not create your share link.") }));
  }

  const url = link.url;
  const message = `Check out this ${contentType} from ${target.authorName || "a business"} on TouchPoint — discover local businesses, earn rewards, and get exclusive offers!\n\n${url}`;
  const enc = encodeURIComponent;
  const log = (channel: ShareChannel) => logShare(contentType, contentId, channel);

  // The social channels are plain links that open in a new tab (so the browser never blocks them).
  const social: { id: ShareChannel; label: string; color: string; glyph: string; href: string }[] = [
    { id: "whatsapp", label: "WhatsApp", color: "#25D366", glyph: "W", href: `https://wa.me/?text=${enc(message)}` },
    { id: "facebook", label: "Facebook", color: "#1877F2", glyph: "f", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { id: "twitter", label: "X", color: "#000000", glyph: "X", href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(message)}` },
  ];

  async function copyLink() {
    setNote((await copyText(url)) ? "Link copied" : "Could not copy. Select the link and copy it by hand.");
  }

  // Instagram has no web share link: copy the link, then open Instagram to paste it.
  async function instagram() {
    log("instagram");
    const ok = await copyText(url);
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    setNote(ok ? "Link copied — paste it in Instagram" : "Open Instagram and paste the link (copy it from below)");
  }

  async function nativeShare() {
    log("native");
    try {
      await navigator.share({ title: target.authorName, text: message.split("\n\n")[0], url });
    } catch {
      // The visitor closed the share sheet: nothing to do.
    }
  }

  if (link.status === "loading") return <SectionLoading label="Preparing your share link" />;
  if (link.status === "failed") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-error-tint p-5 text-center text-[14px] text-destructive">
        <p className="font-semibold">{link.error}</p>
        <button type="button" onClick={retry} className="min-h-11 cursor-pointer rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40">
          Try again
        </button>
      </div>
    );
  }

  if (view === "email") {
    return <ShareEmailPanel contentType={contentType} contentId={contentId} businessId={businessId} authorName={target.authorName || "a business"} onBack={() => setView("channels")} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {social.map((s) => (
          <li key={s.id}>
            <a href={s.href} target="_blank" rel="noopener noreferrer" onClick={() => log(s.id)} className={TILE}>
              <Badge color={s.color}>{s.glyph}</Badge>
              {s.label}
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={instagram} className={`${TILE} w-full`}>
            <Badge color="#C13584">IG</Badge>
            Instagram
          </button>
        </li>
        <li>
          <button type="button" onClick={() => setView("email")} className={`${TILE} w-full`}>
            <Badge color="#1A5C35"><Mail size={20} aria-hidden /></Badge>
            Email
          </button>
        </li>
        {canShare ? (
          <li>
            <button type="button" onClick={nativeShare} className={`${TILE} w-full`}>
              <Badge color="#6B6B6B"><Share2 size={20} aria-hidden /></Badge>
              More
            </button>
          </li>
        ) : null}
        <li>
          <button type="button" onClick={copyLink} className={`${TILE} w-full`}>
            <Badge color="#00B246"><Link2 size={20} aria-hidden /></Badge>
            Copy link
          </button>
        </li>
      </ul>
      <div>
        <p className="mb-1 text-[12px] font-semibold text-muted-foreground">Your link</p>
        <p className="rounded-xl bg-input-fill px-3.5 py-2.5 text-[14px] break-all select-all">{url}</p>
      </div>
      {note ? (
        <p role="status" className="flex items-center gap-2 text-[13px] font-semibold text-brand-dark">
          {note.startsWith("Could not") ? <Copy size={14} aria-hidden /> : <Check size={14} aria-hidden />} {note}
        </p>
      ) : null}
    </div>
  );
}

// "Share" window for an offer, event or post (web version of components/feed/SharePostSheet.tsx): WhatsApp,
// Facebook, X, Instagram, Email, the browser's own share sheet and Copy link. Every share gets a tracked
// link, so people who join through it are connected to you. SMS is not possible in a browser.
// `target` is what to share, or null when the window is closed.
export function ShareDialog({ target, onClose }: { target: ShareTarget | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = target !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // A click on the dark area around the box closes it.
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="share-dialog-title"
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[20px] bg-white p-0 shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/45"
    >
      <div className="flex flex-col gap-4 p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="share-dialog-title" className="text-[18px] font-bold">Share this {target?.contentType ?? "post"}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        {target ? <ShareBody key={`${target.contentType}:${target.contentId}`} target={target} /> : null}
      </div>
    </dialog>
  );
}
