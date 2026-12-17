"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, Loader2, Settings } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { resolveMediaUrl } from "@/lib/api/client";
import { toPlainMessage } from "@/lib/errors";
import { Avatar } from "@/components/detail/Avatar";
import type { SessionProfile } from "@/lib/api/services/auth.service";

// Everything for switching between the personal and the business profile (web version of the app's
// ProfileSwitcherPill and AuthContext.switchProfile). The server remembers which profile is active.
function useProfileSwitcher() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, switchProfile } = useAuth();
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const profiles = user?.profiles ?? [];
  const activeId = user?.active_profile_id ?? user?.profile_id ?? null;

  // Makes `target` the active profile, then opens that profile's home page.
  async function switchTo(target: SessionProfile) {
    if (target.id === activeId || switchingId) return;
    setSwitchingId(target.id);
    setError(null);
    try {
      await switchProfile(target.id);
      // Everything on screen belonged to the other profile.
      queryClient.clear();
      router.replace(target.profile_type === "business" ? "/dashboard" : "/feed");
    } catch (err) {
      setError(toPlainMessage(err, "Could not switch profile. Please try again."));
    } finally {
      setSwitchingId(null);
    }
  }

  return { profiles, activeId, switchingId, error, switchTo, hasMultiple: profiles.length > 1 };
}

// The picture of a profile: a business uses its logo.
function profileImage(p: SessionProfile): string | null {
  return resolveMediaUrl(p.profile_type === "business" ? (p.logo_url ?? p.avatar_url) : p.avatar_url);
}

const TYPE_LABEL = { personal: "Personal", business: "Business" } as const;

// A list of profiles to pick from (used in the phone menu and on the Profile page).
export function SwitchProfileList({ layout = "list" }: { layout?: "list" | "pills" }) {
  const s = useProfileSwitcher();
  if (!s.hasMultiple) return null;
  return (
    <div role="group" aria-label="Switch profile" className={layout === "pills" ? "mt-3 flex flex-wrap justify-center gap-2" : "flex flex-col gap-1"}>
      {layout === "list" ? <p className="px-4 pt-1 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">Switch profile</p> : null}
      {s.profiles.map((p) => {
        const active = p.id === s.activeId;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => s.switchTo(p)}
            disabled={active || s.switchingId !== null}
            aria-pressed={active}
            className={
              layout === "pills"
                ? `flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default ${
                    active ? "border-brand-dark bg-brand-dark text-white" : "border-[#C6E8D4] bg-[#F0FBF4] text-brand-dark hover:bg-light-green disabled:opacity-60"
                  }`
                : `flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-4 text-left text-[15px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-default ${
                    active ? "bg-light-green text-brand-dark" : "text-foreground hover:bg-light-green disabled:opacity-60"
                  }`
            }
          >
            <Avatar key={profileImage(p) ?? p.id} name={p.display_name} url={profileImage(p)} size={layout === "pills" ? 24 : 28} />
            <span className="min-w-0 flex-1 truncate">
              {layout === "pills" ? TYPE_LABEL[p.profile_type] : p.display_name}
              {layout === "list" ? <span className="block text-[12px] font-normal text-muted-foreground">{TYPE_LABEL[p.profile_type]} profile</span> : null}
            </span>
            {s.switchingId === p.id ? <Loader2 size={16} className="animate-spin" aria-hidden /> : active ? <Check size={16} aria-hidden /> : null}
          </button>
        );
      })}
      {s.error ? <p role="alert" className="px-4 text-[13px] text-destructive">{s.error}</p> : null}
    </div>
  );
}

// The account button in the top bar. With one profile it is a plain link to Settings; with a personal
// AND a business profile it opens a menu to switch between them (and still reaches Settings).
export function AccountMenu({ current }: { current: boolean }) {
  const { user } = useAuth();
  const s = useProfileSwitcher();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Close on Escape or a click anywhere else.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (!user) return null;
  const active = s.profiles.find((p) => p.id === s.activeId);
  const picture = resolveMediaUrl(user.avatar_url);
  const face = picture ? (
    // eslint-disable-next-line @next/next/no-img-element -- backend-hosted image, host not configured for next/image yet
    <img src={picture} alt="" className="size-9 rounded-full object-cover" />
  ) : (
    <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-light-green text-[15px] font-bold text-brand-dark">
      {user.display_name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
  const name = <span className="hidden max-w-[160px] truncate text-[14px] font-semibold text-foreground xl:inline">{user.display_name}</span>;

  if (!s.hasMultiple) {
    return (
      <Link
        href="/profile"
        aria-label="Settings"
        aria-current={current ? "page" : undefined}
        title={user.display_name}
        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {face}
        {name}
      </Link>
    );
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu, ${user.display_name}${active ? ` (${TYPE_LABEL[active.profile_type]} profile)` : ""}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full pr-1 outline-none hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary"
      >
        {face}
        {name}
        <ChevronDown size={16} aria-hidden className="text-muted-foreground" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 z-40 mt-2 flex w-72 flex-col gap-1 rounded-2xl bg-white p-2 shadow-[0_6px_18px_rgba(0,0,0,0.16)] ring-1 ring-hairline">
          <SwitchProfileList />
          <div className="my-1 border-t border-hairline" />
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-3 rounded-full px-4 text-[15px] font-semibold text-foreground outline-none hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Settings size={18} aria-hidden /> Settings
          </Link>
        </div>
      ) : null}
    </div>
  );
}
