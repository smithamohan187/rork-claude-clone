import { apiClient } from '../client';
import type { SignupPayload, AuthTokens } from '../auth.api';

export type { SignupPayload };
export type SignUpResponse = AuthTokens;
export type AuthResponse = AuthTokens;

export async function signUp(payload: SignupPayload): Promise<SignUpResponse> {
  const result = await apiClient.post<SignUpResponse>('/auth/signup', payload);
  if (!result.success || !result.data) {
    throw new Error(result.error ?? 'Registration failed. Please try again.');
  }
  return result.data;
}

export interface SignInPayload {
  identifier: string;
  password: string;
  device_info?: string;
}
export async function signIn(payload: SignInPayload): Promise<AuthResponse> {
  const result = await apiClient.post<AuthResponse>('/auth/login', payload);
  if (!result.success || !result.data) {
    throw new Error(result.error ?? 'Login failed. Please try again.');
  }
  return result.data;
}

// Asks the backend to email a 6-digit password reset code.
export async function requestPasswordReset(email: string): Promise<void> {
  const result = await apiClient.post('/auth/forgot-password', { email });
  if (!result.success) {
    throw new Error(result.error ?? 'We could not send the code. Please try again.');
  }
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}

// Sets a new password using the emailed code.
export async function resetPassword(payload: ResetPasswordPayload): Promise<void> {
  const result = await apiClient.post('/auth/reset-password', payload);
  if (!result.success) {
    throw new Error(result.error ?? 'We could not reset your password. Please try again.');
  }
}

export async function signOut(refreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken });
}
