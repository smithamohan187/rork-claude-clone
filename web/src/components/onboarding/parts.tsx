import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// 14 falling dots, positioned with the same formula as the mobile app (no randomness).
const CONFETTI = Array.from({ length: 14 }, (_, i) => ({
  left: (i * 31) % 100,
  delay: (i * 280) % 4000,
  duration: 4200 + ((i * 173) % 2200),
  color: ["#FBBF24", "#1A5C35", "#FCD34D", "#FFFFFF"][i % 4],
  size: 6 + (i % 3) * 3,
}));

// Decorative confetti behind the two welcome slides.
export function ConfettiLayer() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-full opacity-0"
          style={{
            left: `${c.left}%`,
            width: c.size,
            height: c.size,
            backgroundColor: c.color,
            animation: `tp-confetti ${c.duration}ms linear ${c.delay}ms infinite`,
          }}
        />
      ))}
    </div>
  );
}

// Gently grows and shrinks its content, forever.
export function Pulsing({ children, scaleTo = 1.05, duration = 900 }: { children: ReactNode; scaleTo?: number; duration?: number }) {
  return (
    <div
      className="motion-safe:animate-[tp-pulse_var(--tp-duration)_ease-in-out_infinite]"
      style={{ "--tp-scale": scaleTo, "--tp-duration": `${duration * 2}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

// Fades its content up into place after a short delay (used to stagger lists).
export function FadeIn({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <div
      className={`motion-safe:animate-[tp-fade-up_450ms_ease-out_both] ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// The round green badge with an icon that sits at the top of each slide.
export function IconHalo({ icon: Icon, size = 56, className = "mb-6" }: { icon: LucideIcon; size?: number; className?: string }) {
  return (
    <div className={`flex items-center justify-center rounded-full bg-brand-icon-halo p-4 ${className}`}>
      <Icon aria-hidden size={size} strokeWidth={1.75} className="text-brand-icon" />
    </div>
  );
}

// Big centred slide title.
export function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3.5 text-center text-2xl leading-[30px] font-bold tracking-[-0.4px] text-balance [text-shadow:0_1px_6px_rgb(0_0_0/0.7)]">
      {children}
    </h2>
  );
}

// Centred body copy under a slide title.
export function Subtext({ children, className = "mb-[18px] leading-6 text-white/92" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`px-7 text-center text-[15px] [text-shadow:0_1px_4px_rgb(0_0_0/0.5)] ${className}`}>{children}</p>
  );
}
