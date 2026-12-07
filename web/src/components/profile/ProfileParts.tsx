import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

// One entry of the profile menu. Three kinds: a link to a page that exists, a button (e.g. Log out),
// or a greyed-out "Coming soon" tile for a page the website does not have yet.
export interface MenuEntry {
  title: string;
  description: string;
  icon: LucideIcon;
  // Icon colour (the tile behind it is the same colour, very light).
  color: string;
  href?: string;
  onClick?: () => void;
  comingSoon?: boolean;
  danger?: boolean;
}

const TILE =
  "flex min-h-[64px] w-full items-center gap-3 rounded-[14px] border border-hairline bg-white p-3 text-left outline-none transition";

// A single menu tile.
export function MenuTile({ entry }: { entry: MenuEntry }) {
  const Icon = entry.icon;
  const inner = (
    <>
      <span
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
        style={{ backgroundColor: `${entry.color}1F`, color: entry.color }}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[15px] font-semibold ${entry.danger ? "text-destructive" : ""}`}>
          {entry.title}
        </span>
        <span className="block text-[12px] leading-4 text-muted-foreground">{entry.description}</span>
      </span>
    </>
  );

  if (entry.comingSoon) {
    return (
      <div aria-disabled="true" className={`${TILE} cursor-not-allowed bg-input-fill/50 opacity-70`}>
        {inner}
        <span className="shrink-0 rounded-full bg-input-fill px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          Coming soon
        </span>
      </div>
    );
  }

  const live = `${TILE} cursor-pointer hover:border-primary/40 hover:bg-light-green/40 focus-visible:ring-4 focus-visible:ring-primary/40`;
  if (entry.href) {
    return (
      <Link href={entry.href} className={live}>
        {inner}
        <ChevronRight size={18} aria-hidden className="shrink-0 text-placeholder" />
      </Link>
    );
  }
  return (
    <button type="button" onClick={entry.onClick} className={live}>
      {inner}
    </button>
  );
}

// A titled group of menu tiles: one column on phones, two from tablet width up.
export function MenuGroup({ title, entries }: { title: string; entries: MenuEntry[] }) {
  return (
    <section className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
      <h2 className="mb-3 text-[13px] font-semibold tracking-[0.8px] text-muted-foreground uppercase">{title}</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {entries.map((entry) => (
          <MenuTile key={entry.title} entry={entry} />
        ))}
      </div>
    </section>
  );
}

// A number with a small coloured icon and a label (Total Points, Subscribed, ...).
export function StatTile({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  color: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center rounded-[14px] bg-white px-2 py-4 text-center shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
      <span
        aria-hidden
        className="mb-2 flex size-9 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}1F`, color }}
      >
        {icon}
      </span>
      <span className="max-w-full truncate text-[18px] font-bold">{value}</span>
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
    </div>
  );
}

// Grey placeholder shapes shown while the profile loads.
export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading your profile" className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
      <div className="flex flex-col gap-4">
        <div className="flex animate-pulse flex-col items-center gap-3 rounded-[20px] bg-white p-6 ring-1 ring-hairline">
          <div className="size-24 rounded-full bg-input-fill" />
          <div className="h-6 w-40 rounded bg-input-fill" />
          <div className="h-4 w-52 rounded bg-input-fill" />
          <div className="h-7 w-36 rounded-full bg-input-fill" />
        </div>
        <div className="grid animate-pulse grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-[104px] rounded-[14px] bg-input-fill" />
          ))}
        </div>
      </div>
      <div className="h-80 animate-pulse rounded-[20px] bg-input-fill/60" />
    </div>
  );
}
