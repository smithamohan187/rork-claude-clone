"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Gift, Store } from "lucide-react";
import { usePublicProfile } from "@/hooks/usePublicProfile";
import { resolveMediaUrl } from "@/lib/api/client";
import { Avatar } from "@/components/detail/Avatar";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";

// "March 2026"
function monthYear(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// "05 Mar 2026"
function dayMonthYear(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
}

// Another person's profile (web version of app/public-profile.tsx). The person is named in the address,
// as in the app: /public-profile?profileId=<profile id>. Messaging them waits for chat.
export function PublicProfileView() {
  const router = useRouter();
  const profileId = useSearchParams().get("profileId");
  const p = usePublicProfile(profileId);
  const profile = p.profile;

  // The sentence in the "How you're connected" card (same wording as the app).
  const c = p.connection;
  const connectionText = c
    ? c.joined_context === "touchpoints"
      ? c.direction === "joined_via_me"
        ? "Joined TouchPoints through your invite"
        : "You joined through their invite"
      : c.direction === "joined_via_me"
        ? `Joined ${c.business_name ?? "a business"} through your invite`
        : `You joined ${c.business_name ?? "a business"} through their invite`
    : null;

  return (
    <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/profile"))}
          aria-label="Go back"
          className="flex size-11 cursor-pointer items-center justify-center rounded-full text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={22} aria-hidden />
        </button>
        <h1 className="min-w-0 truncate text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">
          {profile?.display_name ?? "Profile"}
        </h1>
      </div>

      {p.isLoading ? (
        <div role="status" aria-label="Loading profile" className="grid animate-pulse grid-cols-1 gap-5 lg:grid-cols-[380px_1fr]">
          <div className="h-60 rounded-[20px] bg-input-fill" />
          <div className="h-60 rounded-[20px] bg-input-fill/60" />
        </div>
      ) : p.error || !profile ? (
        <SectionError message={p.error ?? "Profile not found"} onRetry={profileId ? p.retry : undefined} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[380px_1fr]">
          <section className="rounded-[20px] bg-white p-6 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
            <div className="flex items-center gap-4">
              <Avatar name={profile.display_name} url={resolveMediaUrl(profile.avatar_url)} size={72} />
              <div className="min-w-0">
                <p className="[overflow-wrap:anywhere] text-[20px] leading-6 font-bold text-brand-dark">{profile.display_name}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Member since {monthYear(profile.member_since)}</p>
                {c ? (
                  <span className="mt-2 inline-block rounded-full bg-light-green px-2.5 py-1 text-[11px] font-bold text-brand-dark">
                    {c.direction === "joined_via_me" ? "You referred this person" : "They referred you"}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 divide-x divide-hairline border-t border-hairline pt-4 text-center">
              <div>
                <p className="flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
                  <Store size={14} aria-hidden /> businesses
                </p>
                <p className="mt-1 text-[20px] font-bold text-brand-dark">{profile.businesses_count}</p>
              </div>
              <div>
                <p className="flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
                  <Gift size={14} aria-hidden /> rewards redeemed
                </p>
                <p className="mt-1 text-[20px] font-bold text-brand-dark">{profile.rewards_redeemed}</p>
              </div>
            </div>
          </section>

          <div className="flex min-w-0 flex-col gap-5">
            {c && connectionText ? (
              <section
                aria-label="How you're connected"
                className="flex items-start gap-3 rounded-[16px] border border-[#9FE1CB] bg-[#E1F5EE] p-4"
              >
                <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-[#0F6E56]" />
                <div>
                  <p className="text-[14px] leading-5 font-bold text-[#085041]">{connectionText}</p>
                  {c.joined_at ? <p className="mt-0.5 text-[12px] text-[#0F6E56]">Joined {dayMonthYear(c.joined_at)}</p> : null}
                </div>
              </section>
            ) : null}

            <section className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
              <h2 className="mb-3 text-[13px] font-semibold tracking-[0.8px] text-brand-dark uppercase">Businesses in common</h2>
              {profile.mutual_businesses.length === 0 ? (
                <EmptyBox title="No businesses in common yet" icon={<Store size={20} aria-hidden />} />
              ) : (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {profile.mutual_businesses.map((b) => (
                    <li key={b.id}>
                      <Link
                        href={`/business-profile/${b.id}`}
                        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[12px] border border-hairline bg-white p-3 outline-none transition hover:border-primary/40 hover:bg-light-green/40 focus-visible:ring-4 focus-visible:ring-primary/40"
                      >
                        <Avatar name={b.name} url={resolveMediaUrl(b.logo_url)} size={36} />
                        <span className="min-w-0 break-words text-[14px] font-semibold text-brand-dark">{b.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <p className="text-center text-[12px] text-placeholder">
              Only mutual connections can view each other&apos;s profile on TouchPoint
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
