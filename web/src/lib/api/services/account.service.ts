import { apiClient } from "../client";

// Changes the signed-in person's password (POST /auth/change-password).
// A wrong current password comes back as 401 "Current password is incorrect".
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const result = await apiClient.post("/auth/change-password", { currentPassword, newPassword });
  if (!result.success) throw new Error(result.error ?? "Failed to update password");
}

// One signed-in device / browser (one row of GET /auth/sessions).
export interface AuthSession {
  id: string;
  deviceInfo: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

// Lists this account's active sessions (GET /auth/sessions).
export async function fetchSessions(): Promise<AuthSession[]> {
  const result = await apiClient.get<{ sessions: AuthSession[] }>("/auth/sessions");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your sessions.");
  return result.data.sessions;
}

// Signs one session out (DELETE /auth/sessions/:id).
export async function revokeSession(sessionId: string): Promise<void> {
  const result = await apiClient.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  if (!result.success) throw new Error(result.error ?? "Failed to sign out device");
}
