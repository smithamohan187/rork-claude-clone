"use client";

import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { AlertCircle, CheckCircle, Gift, Tag, Ticket, XCircle, type LucideIcon } from "lucide-react";
import type { Coupon, CouponStatus, RewardType } from "@/lib/api/services/coupons.service";

// Icon for each reward type (same choices as the app).
export const REWARD_ICON: Record<RewardType, LucideIcon> = {
  discount: Tag,
  free_item: Gift,
  voucher: Ticket,
};

// Plain-words name of each reward type.
export const REWARD_LABEL: Record<RewardType, string> = {
  discount: "Discount",
  free_item: "Free item",
  voucher: "Voucher",
};

// A coupon is active only while the server says so AND its time has not run out on this clock.
export function effectiveStatus(coupon: Coupon, now: number): CouponStatus {
  if (coupon.status === "used") return "used";
  if (coupon.status === "expired" || coupon.expiresAt <= now) return "expired";
  return "active";
}

// "9:05" or "1:02:03" from milliseconds.
export function formatCountdown(ms: number): string {
  if (ms <= 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${two(mins)}:${two(secs)}` : `${mins}:${two(secs)}`;
}

// A date and time like "Dec 7, 2026, 3:05 PM" from milliseconds.
export function formatDateTime(ms: number): string {
  return new Date(ms).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

// A short date like "Dec 7, 2026" from milliseconds.
export function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_STYLE: Record<CouponStatus, { label: string; className: string; icon: LucideIcon }> = {
  active: { label: "Active", className: "bg-light-green text-brand-dark", icon: CheckCircle },
  expired: { label: "Expired", className: "bg-error-tint text-destructive", icon: XCircle },
  used: { label: "Used", className: "bg-input-fill text-muted-foreground", icon: AlertCircle },
};

// Small pill: Active / Expired / Used.
export function StatusPill({ status }: { status: CouponStatus }) {
  const { label, className, icon: Icon } = STATUS_STYLE[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${className}`}>
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}

// QR code drawn as one SVG path (made with the qrcode-generator package, like the app). Scales to its box.
export function QrCode({ value, label }: { value: string; label: string }) {
  const { path, size } = useMemo(() => {
    const qr = qrcode(0, "Q");
    qr.addData(value || " ");
    qr.make();
    const count = qr.getModuleCount();
    const margin = 2;
    let d = "";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`;
      }
    }
    return { path: d, size: count + margin * 2 };
  }, [value]);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="block h-full w-full" shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#FFFFFF" />
      <path d={path} fill="#1A1A1A" />
    </svg>
  );
}
