import type { ReactNode } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

// Dark-green text link used under and inside the auth forms.
export const AUTH_TEXT_LINK =
  "rounded-sm text-brand-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary";

// The eye button inside a password box.
export function PasswordToggle({
  shown,
  onToggle,
  label = "password",
}: {
  shown: boolean;
  onToggle: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`${shown ? "Hide" : "Show"} ${label}`}
      className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-placeholder outline-none -mr-1.5 hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
    >
      {shown ? <EyeOff aria-hidden size={18} /> : <Eye aria-hidden size={18} />}
    </button>
  );
}

// The dark-green pill button that submits an auth form. Shows a spinner while busy.
export function AuthSubmitButton({
  busy,
  busyLabel,
  showBusyLabel = false,
  disabled,
  children,
}: {
  busy: boolean;
  busyLabel: string;
  // Sign-up writes the busy text next to the spinner; sign-in only reads it to screen readers.
  showBusyLabel?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={busy || disabled}
      className="mt-2.5 flex h-[52px] w-full md:h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-60"
    >
      {busy ? (
        <>
          <LoaderCircle aria-hidden className="size-5 animate-spin" />
          <span className={showBusyLabel ? undefined : "sr-only"}>{busyLabel}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

// Shown while we check whether the visitor already has a session.
export function AuthChecking() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-10 text-sm text-muted-foreground">
      <LoaderCircle aria-hidden className="size-6 animate-spin text-brand-dark" />
      One moment…
    </div>
  );
}
