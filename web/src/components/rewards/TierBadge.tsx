import { Crown, Diamond, Gem, Medal, Shield, type LucideIcon } from "lucide-react";

// Colours and icon for each tier (same table as the app's components/TierBadge.tsx).
// A tier name the table does not know falls back to grey, so a new tier added in the database never breaks the page.
const TIER_STYLES: Record<string, { gradient: [string, string]; glow: string; icon: LucideIcon }> = {
  Bronze: { gradient: ["#CD7F32", "#8C5A2B"], glow: "#CD7F32", icon: Shield },
  Silver: { gradient: ["#C0C0C0", "#8E8E93"], glow: "#C0C0C0", icon: Medal },
  Gold: { gradient: ["#FFD700", "#B8860B"], glow: "#FFD700", icon: Crown },
  Platinum: { gradient: ["#E5E4E2", "#B8B8B8"], glow: "#FFFFFF", icon: Gem },
  Diamond: { gradient: ["#B9F2FF", "#06B6D4"], glow: "#06B6D4", icon: Diamond },
};
const FALLBACK_STYLE = { gradient: ["#9CA3AF", "#6B7280"] as [string, string], glow: "#9CA3AF", icon: Shield };
const LOCKED_GRADIENT = "linear-gradient(135deg, #D9D9DE, #AEAEB6)";

function styleFor(tierName: string) {
  return TIER_STYLES[tierName] ?? FALLBACK_STYLE;
}

// First colour of the tier's gradient (used for the progress bar and the active tier name).
export function tierColor(tierName: string): string {
  return styleFor(tierName).gradient[0];
}

const SIZES = {
  small: { circle: 28, icon: 13, text: 11, padX: 8, padY: 4 },
  medium: { circle: 44, icon: 20, text: 13, padX: 12, padY: 6 },
  large: { circle: 72, icon: 32, text: 16, padX: 16, padY: 8 },
};

// Round gradient badge for a tier, or a pill with the tier name when showLabel is on.
// `locked` is the grey version for tiers the person has not reached yet.
export function TierBadge({
  tierName,
  size = "medium",
  showLabel = false,
  locked = false,
}: {
  tierName: string;
  size?: "small" | "medium" | "large";
  showLabel?: boolean;
  locked?: boolean;
}) {
  const style = styleFor(tierName);
  const dims = SIZES[size];
  const Icon = style.icon;
  const background = locked ? LOCKED_GRADIENT : `linear-gradient(135deg, ${style.gradient[0]}, ${style.gradient[1]})`;
  const shadow = locked ? undefined : `0 3px 8px ${style.glow}80`;
  const border = locked ? "2px solid rgba(0,0,0,0.06)" : "2px solid rgba(255,255,255,0.4)";
  const iconColor = locked ? "#9AA3AD" : "#FFFFFF";

  if (showLabel) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full font-bold tracking-wide"
        style={{
          background,
          boxShadow: shadow,
          border,
          color: iconColor,
          fontSize: dims.text,
          padding: `${dims.padY}px ${dims.padX}px`,
        }}
      >
        <Icon size={dims.icon * 0.65} aria-hidden />
        {tierName}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={`${tierName} tier${locked ? " (locked)" : ""}`}
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: dims.circle, height: dims.circle, background, boxShadow: shadow, border, color: iconColor }}
    >
      <Icon size={dims.icon} aria-hidden />
    </span>
  );
}
