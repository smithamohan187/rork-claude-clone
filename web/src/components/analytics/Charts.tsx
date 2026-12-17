"use client";

import { useId, useState } from "react";
import type { AnalyticsSeriesPoint } from "@/lib/api/services/analytics.service";

export const BRAND = "#1A5C35";
// The app's four chart colours, in the app's order.
export const SLICE_COLORS = ["#1A5C35", "#0D9488", "#E5A100", "#EF5A6F"];

const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 40 };

// A tidy top for the axis: 4, 8, 12 ... 40, 80, 100 ...
function niceMax(max: number): number {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (max <= m * pow) return m * pow;
  return 10 * pow;
}

const dayLabel = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const longDay = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

// Evenly spaced positions for about four date labels.
function labelIndices(n: number): number[] {
  if (n <= 1) return [0];
  const count = Math.min(4, n);
  return Array.from({ length: count }, (_, i) => Math.round((i * (n - 1)) / (count - 1)));
}

// Shared frame: axes, gridlines and a hover tooltip. `kind` picks bars or a line.
export function SeriesChart({ points, kind, noun, label }: { points: AnalyticsSeriesPoint[]; kind: "bar" | "line"; noun: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const descId = useId();
  const n = points.length;
  const top = niceMax(Math.max(0, ...points.map((p) => p.count)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (kind === "bar" ? ((i + 0.5) / n) * innerW : n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * top * 100) / 100);
  const total = points.reduce((s, p) => s + p.count, 0);
  const slot = innerW / Math.max(n, 1);

  function pick(clientX: number, rect: DOMRect) {
    const px = ((clientX - rect.left) / rect.width) * W - PAD.left;
    const i = kind === "bar" ? Math.floor(px / slot) : Math.round((px / innerW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  }

  const barW = Math.max(2, Math.min(18, slot - 2));
  const hovered = hover != null ? points[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={label}
        aria-describedby={descId}
        className="h-auto w-full touch-pan-y"
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#EFECF6" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#6B7280">{t}</text>
          </g>
        ))}
        {labelIndices(n).map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 && n > 1 ? "start" : i === n - 1 && n > 1 ? "end" : "middle"} fontSize={11} fill="#6B7280">{dayLabel(points[i].date)}</text>
        ))}
        {kind === "bar"
          ? points.map((p, i) => {
              const h = (p.count / top) * innerH;
              return h > 0 ? <rect key={p.date} x={x(i) - barW / 2} y={y(p.count)} width={barW} height={h} rx={Math.min(3, barW / 2)} fill={BRAND} opacity={hover == null || hover === i ? 1 : 0.45} /> : null;
            })
          : (
            <>
              <polyline fill="none" stroke={BRAND} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={points.map((p, i) => `${x(i)},${y(p.count)}`).join(" ")} />
              {hover != null ? <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="#9CA3AF" strokeDasharray="3 3" /> : null}
              {points.map((p, i) => (n <= 31 || hover === i) && (p.count > 0 || hover === i) ? <circle key={p.date} cx={x(i)} cy={y(p.count)} r={hover === i ? 5 : 3.5} fill={BRAND} stroke="#fff" strokeWidth={2} /> : null)}
            </>
          )}
      </svg>
      {hovered ? (
        <div aria-hidden className="pointer-events-none absolute top-0 rounded-lg bg-[#262626] px-3 py-1.5 text-[12px] text-white shadow-lg" style={{ left: `clamp(0%, ${(x(hover as number) / W) * 100 - 10}%, 80%)` }}>
          <span className="font-semibold">{hovered.count} {noun}</span> · {longDay(hovered.date)}
        </div>
      ) : null}
      <p id={descId} className="sr-only">{label}: {total} {noun} in total over {n} days. The data table below lists each day.</p>
      <details className="mt-2 print:hidden">
        <summary className="cursor-pointer text-[13px] font-semibold text-brand-dark">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-xl ring-1 ring-hairline">
          <table className="w-full text-left text-[13px]">
            <thead className="sticky top-0 bg-input-fill text-[11px] tracking-wide text-muted-foreground uppercase"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">{noun}</th></tr></thead>
            <tbody>{points.map((p) => <tr key={p.date} className="border-t border-hairline"><td className="px-3 py-1.5">{longDay(p.date)}</td><td className="px-3 py-1.5">{p.count}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// Points breakdown: a ring with a legend that always shows the numbers (so no slice depends on colour alone).
export function Donut({ slices }: { slices: { label: string; value: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((s, x) => s + x.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  // Where each slice starts around the ring.
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, x) => sum + (x.value / total) * C, 0));
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 140 140" role="img" aria-label={`Points breakdown: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`} className="size-40 shrink-0">
        <circle cx={70} cy={70} r={R} fill="none" stroke="#F3F4F6" strokeWidth={18} />
        <g transform="rotate(-90 70 70)">
          {slices.map((s, i) => {
            const len = (s.value / total) * C;
            return (
              <circle key={s.label} cx={70} cy={70} r={R} fill="none" stroke={SLICE_COLORS[i % SLICE_COLORS.length]} strokeWidth={active === i ? 22 : 18} strokeDasharray={`${Math.max(len - 2, 0)} ${C}`} strokeDashoffset={-starts[i]} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} />
            );
          })}
        </g>
        <text x={70} y={68} textAnchor="middle" fontSize={20} fontWeight={700} fill="#1A1730">{total.toLocaleString()}</text>
        <text x={70} y={86} textAnchor="middle" fontSize={11} fill="#6B7280">points</text>
      </svg>
      <ul className="w-full min-w-0 flex-1 space-y-2">
        {slices.map((s, i) => (
          <li key={s.label} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} className={`flex items-center gap-3 rounded-lg px-2 py-1 text-[14px] ${active === i ? "bg-input-fill" : ""}`}>
            <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="font-semibold">{s.value.toLocaleString()}</span>
            <span className="w-12 text-right text-[12px] text-muted-foreground">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
