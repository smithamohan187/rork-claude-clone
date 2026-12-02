import { apiClient, setAccessToken } from "../client";

// Shape returned by GET /auth/session (see .claude/modules/auth.md).
export interface SessionProfile {
  id: string;
  profile_type: "personal" | "business";
  display_name: string;
  avatar_url: string | null;
}

export interface SessionUser {
  user_id: string;
  email: string | null;
  phone: string | null;
  active_profile_id: string;
  profile_id: string;
  profile_type: "personal" | "business";
  display_name: string;
  avatar_url: string | null;
  profiles?: SessionProfile[];
}

export interface SignInPayload {
  identifier: string; // email or phone
  password: string;
}

interface LoginResponse {
  accessToken: string;
}

// Signs in, keeps the access token in memory, and returns the session.
// (The refresh token arrives as an httpOnly cookie — the page never sees it.)
export async function signIn(payload: SignInPayload): Promise<SessionUser> {
  const result = await apiClient.post<LoginResponse>("/auth/login", {
    ...payload,
    device_info: "Web Browser",
  });
  if (!result.success || !result.data?.accessToken) {
    throw new Error(result.error ?? "Sign in failed. Please try again.");
  }
  setAccessToken(result.data.accessToken);
  return getSession();
}

// Body of POST /auth/signup (same fields as the mobile app; rules live in auth.schema.js).
export interface SignUpPayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  location?: string;
  interests?: string[]; // category ids
  referral_code?: string;
}

// Creates a personal account, keeps the access token in memory, and returns the session.
export async function signUp(payload: SignUpPayload): Promise<SessionUser> {
  const result = await apiClient.post<LoginResponse>("/auth/signup", payload);
  if (!result.success || !result.data?.accessToken) {
    throw new Error(result.error ?? "Registration failed. Please try again.");
  }
  setAccessToken(result.data.accessToken);
  try {
    return await getSession();
  } catch {
    // The account exists now, so "try again" would only say the email is already registered.
    throw new Error("Your account was created, but we couldn't sign you in. Please log in.");
  }
}

export async function getSession(): Promise<SessionUser> {
  const result = await apiClient.get<SessionUser>("/auth/session");
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Could not load your session.");
  }
  return result.data;
}

// Revokes the refresh token server-side (read from the cookie) and clears the cookie.
export async function signOut(): Promise<void> {
  await apiClient.post("/auth/logout", {});
  setAccessToken(null);
}
