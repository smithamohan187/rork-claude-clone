"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/lib/api/client";

// Placeholder signed-in page — proves auth end to end. Real dashboards come next.
export default function DashboardPage() {
  const router = useRouter();
  const { user, authLoading, isAuthenticated, signOut } = useAuth();

  // Not signed in → back to the sign-in page (once we know for sure).
  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.replace("/sign-in");
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || !user) {
    return <main className="flex flex-1 items-center justify-center text-muted-foreground">Loading…</main>;
  }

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
      <div>
        <Button
          variant="outline"
          onClick={async () => {
            await signOut();
            router.replace("/sign-in");
          }}
        >
          Sign out
        </Button>
      </div>
    </main>
  );
}
