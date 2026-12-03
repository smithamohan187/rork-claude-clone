"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, FileText, Tag } from "lucide-react";
import { SectionError } from "@/components/business-profile/parts";

// Shared pieces of the offer, event and post detail pages.

// Page frame: white background, content kept to about 1200px wide.
export function DetailShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-5 pb-12 md:px-6 md:py-6">{children}</main>;
}

// "Back" link. It goes to the page the visitor came from, or to `fallbackHref` when there is no earlier page.
export function BackButton({ fallbackHref, label = "Back" }: { fallbackHref: string; label?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallbackHref))}
      className="mb-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
    >
      <ArrowLeft size={18} aria-hidden />
      {label}
    </button>
  );
}

// Grey placeholder boxes while the page loads (same shape as the page).
export function DetailSkeleton() {
  return (
    <DetailShell>
      <div role="status" aria-label="Loading" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <div className="aspect-[16/9] w-full animate-pulse rounded-[20px] bg-input-fill" />
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-input-fill" />
          <div className="h-4 w-full animate-pulse rounded-lg bg-input-fill" />
          <div className="h-4 w-2/3 animate-pulse rounded-lg bg-input-fill" />
        </div>
        <div className="h-64 animate-pulse rounded-[20px] bg-input-fill" />
      </div>
    </DetailShell>
  );
}

// Shown when the item cannot be loaded: it may be gone (404) or the network failed.
export function DetailNotAvailable({
  title,
  hint,
  message,
  onRetry,
  backHref,
  backLabel,
}: {
  title: string;
  hint: string;
  message?: string | null;
  onRetry?: () => void;
  backHref: string;
  backLabel: string;
}) {
  return (
    <DetailShell>
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 py-16 text-center">
        <h1 className="text-[22px] font-bold text-foreground">{title}</h1>
        <p className="text-[15px] text-muted-foreground">{hint}</p>
        {message ? <SectionError message={message} onRetry={onRetry} /> : null}
        <BackButton fallbackHref={backHref} label={backLabel} />
      </div>
    </DetailShell>
  );
}

// Big picture at the top of a detail page. Items without a picture get a green block with an icon.
// `children` are badges placed over the bottom-left corner of the picture.
// `icon` is the symbol shown on the green block when there is no picture (default: a tag, as for offers).
export function DetailHero({ src, alt, icon = "tag", children }: { src: string | null; alt: string; icon?: "tag" | "calendar" | "post"; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-primary to-brand-dark">
      <div className={`max-h-[460px] w-full ${src ? "aspect-[16/9]" : "aspect-[21/9]"}`}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture; the backend host is not set up for next/image
          <img src={src} alt={alt} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-white/70" aria-hidden>
            {icon === "calendar" ? <Calendar size={56} strokeWidth={1.5} /> : icon === "post" ? <FileText size={56} strokeWidth={1.5} /> : <Tag size={56} strokeWidth={1.5} />}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" aria-hidden />
      {children ? <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}
