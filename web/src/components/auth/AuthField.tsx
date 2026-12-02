import type { ComponentProps, ReactNode } from "react";

type FieldFrameProps = {
  id: string;
  label: ReactNode;
  error?: string;
  // Optional link shown on the right of the label (e.g. "Forgot Password?").
  labelAction?: ReactNode;
  // Optional content between the box and the error (e.g. password strength).
  below?: ReactNode;
  // Optional help text under the field.
  hint?: string;
};

// The ids that connect a control to its error and help text, for screen readers.
export function describedBy(id: string, error?: string, hint?: string): string | undefined {
  return [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
}

// Everything around a control, in the mobile app's style: label, grey rounded box, green border
// when focused, red border and message when invalid. The control itself goes inside the box.
export function FieldFrame({
  id,
  label,
  error,
  labelAction,
  below,
  hint,
  children,
}: FieldFrameProps & { children: ReactNode }) {
  return (
    <div className="mb-3.5">
      <div className="mb-2 flex items-center justify-between gap-3 text-[13px] font-semibold">
        <label htmlFor={id}>{label}</label>
        {labelAction}
      </div>
      <div
        className={`relative flex h-[52px] items-center gap-2.5 rounded-[12px] border-2 bg-input-fill pr-4 transition-colors md:h-11 md:rounded-[8px] ${
          error ? "border-destructive" : "border-transparent focus-within:border-primary"
        }`}
      >
        {children}
      </div>
      {below}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 pl-1 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 pl-0.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

type AuthFieldProps = ComponentProps<"input"> &
  FieldFrameProps & {
    // Optional fixed text inside the box, before the typed text (e.g. a country code).
    leading?: ReactNode;
    // Optional button shown inside the box, after the text (e.g. show password).
    trailing?: ReactNode;
  };

// One labelled text input.
export function AuthField({
  id,
  label,
  error,
  labelAction,
  leading,
  trailing,
  below,
  hint,
  ...inputProps
}: AuthFieldProps) {
  return (
    <FieldFrame id={id} label={label} error={error} labelAction={labelAction} below={below} hint={hint}>
      {leading}
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        // 16px typed text on phones stops iOS from zooming in when the box is tapped; the
        // smaller placeholder keeps the longer hints from being cut off (smaller again on the
        // narrowest phones).
        className={`h-full min-w-0 flex-1 rounded-[10px] bg-transparent text-base outline-none read-only:text-muted-foreground placeholder:text-sm placeholder:text-placeholder max-[359px]:placeholder:text-[13px] sm:text-[15px] sm:placeholder:text-[15px] ${
          leading ? "" : "pl-4"
        }`}
        {...inputProps}
      />
      {trailing}
    </FieldFrame>
  );
}
