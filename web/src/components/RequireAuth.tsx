"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { signInUrlFor } from "@/lib/returnTo";

// Shows its content only to signed-in visitors. Everyone else is sent to the sign-in page and brought back here afterwards.
// Nothing inside is rendered (or loaded) until the visitor is known to be signed in.
// This is a convenience for the screen: the backend still checks the token on protected data.
export function RequireAuth({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { authLoading, isAuthenticated } = useAuth();

  useEffect(() => {
    // Remember the page (with its search/filter) so signing in brings the visitor back to it.
    if (!authLoading && !isAuthenticated) router.replace(signInUrlFor(pathname + window.location.search));
  }, [authLoading, isAuthenticated, pathname, router]);

  return authLoading || !isAuthenticated ? fallback : children;
}
