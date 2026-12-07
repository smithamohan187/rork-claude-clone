"use client";

import { AppHeader } from "@/components/AppHeader";
import { PublicHeader } from "@/components/public/PublicHeader";
import { useAuth } from "@/hooks/useAuth";

// Signed-in visitors get the normal app header; everyone else (and while we are still checking) gets the public one.
export function AuthAwareHeader() {
  const { isAuthenticated, authLoading } = useAuth();
  return !authLoading && isAuthenticated ? <AppHeader /> : <PublicHeader />;
}
