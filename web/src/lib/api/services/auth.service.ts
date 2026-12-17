import { apiClient, setAccessToken } from "../client";

// Shape returned by GET /auth/session (see .claude/modules/auth.md).
export interface SessionProfile {
  id: string;
  profile_type: "personal" | "business";
  display_name: string;
  avatar_url: string | null;
  // A business profile's real picture is its logo.
  logo_url?: string | null;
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
  // Set when the visitor came from an invite / share link (see lib/pendingInvite.ts).
  customer_invite_code?: string;
  share_referral_code?: string;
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

// Asks the backend to email a 6-digit password reset code (POST /auth/forgot-password).
// The backend answers "ok" for any valid email, so this never reveals whether an account exists.
export async function requestPasswordReset(email: string): Promise<void> {
  const result = await apiClient.post("/auth/forgot-password", { email });
  if (!result.success) {
    throw new Error(result.error ?? "We could not send the code. Please try again.");
  }
}

// Body of POST /auth/reset-password (rules live in resetPasswordSchema in auth.schema.js).
export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}

// Sets a new password using the emailed code. This also signs the user out on every device.
export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  const result = await apiClient.post("/auth/reset-password", payload);
  if (!result.success) {
    throw new Error(result.error ?? "We could not reset your password. Please try again.");
  }
}

// Makes another of the account's profiles (personal or business) the active one. The server remembers it.
export async function switchActiveProfile(profileId: string): Promise<void> {
  const result = await apiClient.post("/auth/switch-profile", { profile_id: profileId });
  if (!result.success) throw new Error(result.error ?? "Could not switch profile");
}
