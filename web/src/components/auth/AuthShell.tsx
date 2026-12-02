import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { BackgroundScreen } from "@/components/BackgroundScreen";

// On phones every layout is a single narrow card. On larger screens:
// "wide" (long forms) is a broad card with room for two columns of fields;
// "split" (short forms) is a card with two panels side by side.
const LAYOUTS = {
  wide: "max-w-[420px] p-7 md:max-w-[860px] md:px-12 md:py-9",
  split: "max-w-[420px] p-7 md:grid md:max-w-[860px] md:grid-cols-2 md:overflow-hidden md:p-0",
} as const;

// The shared look of the sign-in / sign-up screens: photo background, round back button
// and a white card in the middle. "notice" is drawn outside the card, for pop-up messages.
export function AuthShell({
  children,
  notice,
  layout,
}: {
  children: ReactNode;
  notice?: ReactNode;
  layout: keyof typeof LAYOUTS;
}) {
  return (
    <BackgroundScreen variant="auth">
      <header className="shrink-0 px-4 pt-3">
        <Link
          href="/"
          aria-label="Back to home"
          className="flex size-10 items-center justify-center rounded-full bg-white/18 text-white outline-none transition hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowLeft aria-hidden size={20} />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-6">
        <div
          className={`w-full rounded-[20px] bg-white text-foreground shadow-[0_8px_24px_rgb(0_0_0/0.18)] motion-safe:animate-[tp-fade-up_0.5s_ease-out_both] ${LAYOUTS[layout]}`}
        >
          {children}
        </div>
      </main>
      {notice}
    </BackgroundScreen>
  );
}
