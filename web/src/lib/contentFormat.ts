// Small helpers shared by the offer, event and post detail pages.
// (Dates and numbers for the business profile live in components/business-profile/format.ts.)

// "Jan 5, 2026", or a dash when there is no date.
export function formatDay(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// How long is left, e.g. "Expires in 2d 4h". `soon` is true in the last 24 hours.
export function getCountdown(expiresAt: string | null): { label: string; expired: boolean; soon: boolean } {
  if (!expiresAt) return { label: "No expiry", expired: false, soon: false };
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (Number.isNaN(diff)) return { label: "No expiry", expired: false, soon: false };
  if (diff <= 0) return { label: "Expired", expired: true, soon: false };
  const days = Math.floor(diff / 86_400_000);
  const hrs = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const soon = diff <= 86_400_000;
  if (days > 0) return { label: `Expires in ${days}d ${hrs}h`, expired: false, soon };
  if (hrs > 0) return { label: `Expires in ${hrs}h ${mins}m`, expired: false, soon };
  return { label: `Expires in ${mins}m`, expired: false, soon };
}

// 12.5 becomes "$12.50".
export function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

// Round avatar colours, picked from the person's name so it stays the same every time.
const AVATAR_COLORS = ["#1A5C35", "#3B82F6", "#EC4899", "#E0A52E", "#8B5CF6", "#10B981"];
export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

// "Saturday, January 5, 2026", or a dash when there is no date.
export function formatLongDay(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

// Event price is free text ("15", "$15", "15 per person"): numbers get a pound sign like the app, other text stays as typed.
export function formatEventPrice(price: string): string {
  const trimmed = price.trim();
  const numericPart = trimmed.replace(/^[^0-9]*/, "");
  return numericPart ? `£${numericPart}` : trimmed;
}
