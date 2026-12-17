"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { resolveMediaUrl } from "@/lib/api/client";
import { takeWelcomeToast } from "@/lib/welcomeToast";
import { SuccessNotice } from "@/components/auth/FormParts";
import { BusinessDashboardView } from "./BusinessDashboardView";

// How long the welcome toast stays up.
const TOAST_MS = 4000;

// The signed-in home at /dashboard: the business dashboard for a business profile; a personal profile only
// sees a short welcome here before it is sent to the feed.
export function DashboardView() {
  const { user, authLoading } = useAuth();
  const router = useRouter();
  const isPersonal = user?.profile_type === "personal";
  const [toast, setToast] = useState<string | null>(null);

  // A sign-up page may have left a welcome message; show it once, then let it fade away.
  // The message is read inside the timer so a dev-mode double run can't lose it.
  // A personal profile has no dashboard: its home is the feed (like the app). It is sent there
  // as soon as the welcome message (if any) has been shown.
  useEffect(() => {
    let hide: ReturnType<typeof setTimeout> | undefined;
    const show = setTimeout(() => {
      const message = takeWelcomeToast();
      if (!message) {
        if (isPersonal) router.replace("/feed");
        return;
      }
      setToast(message);
      hide = setTimeout(() => {
        setToast(null);
        if (isPersonal) router.replace("/feed");
      }, TOAST_MS);
    }, 0);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [isPersonal, router]);

  // (Not signed in → sign-in page is handled by app/(app)/layout.tsx.)
  if (authLoading || !user) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Loading…</main>;
  }

  // A business account: the real dashboard (a personal profile is sent to the feed above).
  if (user.profile_type === "business") return <BusinessDashboardView toast={toast} />;

  const avatar = resolveMediaUrl(user.avatar_url);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-12">
      <div className="flex items-center gap-4">
        {avatar && (
          // eslint-disable-next-line @next/next/no-img-element -- backend-hosted image, host not configured for next/image yet
          <img src={avatar} alt="" className="size-14 rounded-full object-cover" />
        )}
        <div>
          <h1 className="text-2xl font-bold">Welcome, {user.display_name}</h1>
          <p className="text-sm capitalize text-muted-foreground">{user.profile_type} profile</p>
        </div>
      </div>
      <SuccessNotice message={toast} />
    </main>
  );
}
