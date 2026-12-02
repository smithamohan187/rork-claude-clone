"use client";

import { useContext } from "react";
import { AuthContext } from "@/contexts/AuthContext";

// Access auth state anywhere under <Providers>.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
