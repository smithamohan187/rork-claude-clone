"use client";

import { Play } from "lucide-react";

// Turns a YouTube or Vimeo link into the address of its embedded player (same rule as the app); anything else gives null.
export function getEmbedVideoUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/i);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

// Only http(s) links may be opened (a business could paste anything).
function isWebLink(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

// The video of a post: an uploaded file plays in the page, a YouTube / Vimeo link is embedded,
// any other link becomes a "Watch video" card that opens in a new tab.
export function PostVideo({ url, type }: { url: string; type: "upload" | "link" | null }) {
  const frame = "relative overflow-hidden rounded-[20px] bg-black";
  if (type === "upload") {
    return (
      <div className={frame}>
        <video src={url} controls preload="metadata" className="aspect-video max-h-[520px] w-full bg-black" />
      </div>
    );
  }
  const embed = getEmbedVideoUrl(url);
  if (embed) {
    return (
      <div className={`${frame} aspect-video`}>
        <iframe
          src={embed}
          title="Post video"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="size-full border-0"
        />
      </div>
    );
  }
  if (!isWebLink(url)) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex aspect-[21/9] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] bg-gradient-to-br from-primary to-brand-dark text-white outline-none transition hover:opacity-95 focus-visible:ring-4 focus-visible:ring-primary/40"
    >
      <Play size={44} fill="currentColor" aria-hidden />
      <span className="text-[15px] font-bold">Watch video</span>
    </a>
  );
}
