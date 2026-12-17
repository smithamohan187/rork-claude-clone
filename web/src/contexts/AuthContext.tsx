"use client";

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { refreshAccessToken, setAccessToken } from "@/lib/api/client";
import * as authService from "@/lib/api/services/auth.service";
import type { SessionUser, SignInPayload, SignUpPayload } from "@/lib/api/services/auth.service";

interface AuthContextValue {
  user: SessionUser | null;
  // true until we know whether the visitor already has a valid session (cookie)
  authLoading: boolean;
  isAuthenticated: boolean;
  signIn: (payload: SignInPayload) => Promise<void>;
  signUp: (payload: SignUpPayload) => Promise<void>;
  refreshSession: () => Promise<void>;
  // Switches between the personal and the business profile, then re-reads the session.
  switchProfile: (profileId: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // On first load, try to restore a session from the httpOnly refresh cookie.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const refreshed = await refreshAccessToken();
        if (refreshed.success) {
          const session = await authService.getSession();
          if (!cancelled) setUser(session);
        }
      } catch {
        // Not signed in (or session expired) — leave user as null.
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (payload: SignInPayload) => {
    const session = await authService.signIn(payload);
    setUser(session);
  }, []);

  // Registers a new account; the visitor is signed in straight away, like in the app.
  const signUp = useCallback(async (payload: SignUpPayload) => {
    const session = await authService.signUp(payload);
    setUser(session);
  }, []);

  // Re-reads the session, e.g. after the server switches the active profile to a new business.
  const refreshSession = useCallback(async () => {
    setUser(await authService.getSession());
  }, []);

  const switchProfile = useCallback(async (profileId: string) => {
    await authService.switchActiveProfile(profileId);
    setUser(await authService.getSession());
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authService.signOut();
    } finally {
      // Always drop local state, even if the network call failed.
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, authLoading, isAuthenticated: user !== null, signIn, signUp, refreshSession, switchProfile, signOut }),
    [user, authLoading, signIn, signUp, refreshSession, switchProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
