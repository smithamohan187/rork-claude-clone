// Small text helpers for the business profile page (same wording as the mobile screen).

// 1200 becomes "1.2k"; smaller numbers stay as they are.
export function formatNumber(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}

// "Jan 5, 2026"
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// "6:30 PM"
export function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

// The headline of an offer, e.g. "70% off".
export function formatDiscount(offer: {
  discount_type: "percent" | "flat" | "bogo" | "freebie" | null;
  discount_value: number | null;
}): string {
  if (offer.discount_type === "percent" && offer.discount_value) return `${offer.discount_value}% off`;
  if (offer.discount_type === "flat" && offer.discount_value) return `$${offer.discount_value} off`;
  if (offer.discount_type === "bogo") return "Buy 1 Get 1";
  if (offer.discount_type === "freebie") return "Free item";
  return "Special deal";
}

// "2 hours ago", "3d ago", or a short date for older things.
export function relativeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Business initials for the logo placeholder: "Diet Health" becomes "DH".
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
