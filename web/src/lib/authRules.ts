// Form rules shared by the two sign-up screens (customer and business).
import { z } from "zod";
import { toPlainMessage } from "@/lib/errors";

// A simple "something@something.something" check, same as the mobile app.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Turns a "what is wrong with this text" function into a zod rule that reports a single message.
export function checkedString(problem: (value: string) => string | null) {
  return z.string().superRefine((value, ctx) => {
    const message = problem(value);
    if (message) ctx.addIssue({ code: "custom", message });
  });
}

// The first password rule that is not met, or null if it is fine.
// Same rules as the backend registerSchema (backend/src/modules/auth/auth.schema.js).
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number";
  return /[^A-Za-z0-9]/.test(password) ? null : "Password must contain at least one special character";
}

export type StrengthLevel = 0 | 1 | 2 | 3 | 4;

// Same scoring as the mobile app's password strength bar.
export function computeStrength(password: string): StrengthLevel {
  if (password.length === 0) return 0;
  if (password.length < 8) return 1;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9]/.test(password);
  if (hasUpper && hasLower && hasNumber && hasSpecial) return 4;
  if (/[a-zA-Z]/.test(password) && hasNumber) return 3;
  return 2;
}

// The backend's validator names fields in quotes (e.g. '"email" must be a valid email').
// Swap those for words a visitor understands.
export function toSignUpMessage(err: unknown): string {
  const message = toPlainMessage(err, "Registration failed. Please try again.");
  if (!message.startsWith('"')) return message;
  if (message.startsWith('"email"')) return "Enter a valid email address";
  return "Some of your details weren't accepted. Please check them and try again.";
}

// Backend validation messages start with a quoted field name (e.g. '"email" must be a valid
// email'). Swap those for words a visitor understands; other messages pass through unchanged.
export function toApiFieldMessage(message: string): string {
  if (!message.startsWith('"')) return message;
  if (message.startsWith('"email"')) return "Enter a valid email address.";
  if (message.startsWith('"code"')) return "Enter the 6-digit code from your email.";
  return "Some of your details weren't accepted. Please check them and try again.";
}
