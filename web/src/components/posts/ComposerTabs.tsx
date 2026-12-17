"use client";

import Link from "next/link";
import { isOwnerPageReady } from "@/lib/ownerPages";

const TABS = [
  { key: "post", label: "Post", href: "/posts/new" },
  { key: "event", label: "Event", href: "/events/new" },
  { key: "offer", label: "Offer", href: "/offers/new" },
] as const;

// The Post / Event / Offer switch at the top of the "create" pages (the app's composer tabs).
// A page that is not on the website yet shows "Coming soon".
export function ComposerTabs({ current }: { current: "post" | "event" | "offer" }) {
  return (
    <nav aria-label="What to create" className="flex gap-2 rounded-full bg-input-fill p-1">
      {TABS.map((t) => {
        const here = t.key === current;
        if (!here && !isOwnerPageReady(t.href)) {
          return (
            <span key={t.key} className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full text-[14px] font-semibold text-placeholder">
              {t.label}
              <span className="rounded-full bg-hairline px-2 py-0.5 text-[10px]">Coming soon</span>
            </span>
          );
        }
        return (
          <Link key={t.key} href={t.href} aria-current={here ? "page" : undefined} className={`flex min-h-10 flex-1 items-center justify-center rounded-full text-[14px] font-semibold outline-none focus-visible:ring-4 focus-visible:ring-primary/40 ${here ? "bg-white text-brand-dark shadow" : "text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
