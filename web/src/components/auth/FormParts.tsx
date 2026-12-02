// Building blocks shared by the two sign-up forms (customer and business).
import Link from "next/link";
import type { ReactNode } from "react";
import { AUTH_TEXT_LINK, AuthSubmitButton } from "./AuthControls";

// A field name with the app's red star (required) or grey "(Optional)" tag.
export function FieldLabel({ text, optional = false }: { text: string; optional?: boolean }) {
  return optional ? (
    <>
      {text} <span className="text-xs font-normal text-placeholder">(Optional)</span>
    </>
  ) : (
    <>
      {text}
      <span aria-hidden className="text-destructive">
        {" "}
        *
      </span>
    </>
  );
}

// A titled group of fields. One column on phones, two side by side on larger screens.
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-3 border-t border-hairline pt-5 first:mt-0 first:border-t-0 first:pt-0">
      <h2 className="mb-3.5 text-[11px] font-semibold tracking-[1.1px] text-brand-dark/55 uppercase">
        {title}
      </h2>
      <div className="grid grid-cols-1 items-start md:grid-cols-2 md:gap-x-6">{children}</div>
    </section>
  );
}

// The red box above the submit button that explains why submitting failed.
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mb-3.5 rounded-[12px] bg-error-tint px-3.5 py-3 text-[13px] font-medium text-destructive">
      {message}
    </p>
  );
}

// The bottom of a sign-up form: submit button and "Log In" link.
// On larger screens the link sits on the left and the button on the right.
export function SignUpFooter({
  busy,
  busyLabel,
  disabled,
  children,
}: {
  busy: boolean;
  busyLabel: string;
  disabled?: boolean;
  // The button's text.
  children: ReactNode;
}) {
  return (
    <div className="mt-3 border-t border-hairline pt-3 md:flex md:flex-row-reverse md:items-center md:justify-between md:gap-6 md:pt-5">
      <div className="md:w-60">
        <AuthSubmitButton busy={busy} busyLabel={busyLabel} showBusyLabel disabled={disabled}>
          {children}
        </AuthSubmitButton>
      </div>

      <p className="mt-1 pt-4 text-center text-sm text-muted-foreground md:mt-2.5 md:pt-0">
        Already have an account?{" "}
        <Link href="/sign-in" replace className={`font-semibold ${AUTH_TEXT_LINK}`}>
          Log In
        </Link>
      </p>
    </div>
  );
}

// The dark pop-up message at the bottom of the screen (the app's snackbar).
// It is always in the page so screen readers hear the message when it appears.
export function SuccessNotice({ message }: { message: string | null }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex justify-center p-4">
      {message && (
        <p className="w-full max-w-[420px] rounded-[8px] bg-foreground px-4 py-3.5 text-sm text-white shadow-[0_6px_18px_rgb(0_0_0/0.16)] motion-safe:animate-[tp-fade-up_0.25s_ease-out]">
          {message}
        </p>
      )}
    </div>
  );
}

// The heading of a short ("split") auth card: sits above the form on phones and becomes the
// green side panel on larger screens. "children" is extra text under the subtitle.
export function SplitHeading({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-[22px] md:mb-0 md:flex md:flex-col md:justify-center md:bg-brand-dark md:p-10 md:text-white lg:p-12">
      <p className="mb-8 hidden items-center gap-2 text-lg font-bold md:flex">
        <span aria-hidden className="size-2.5 rounded-full bg-white" />
        TouchPoint
      </p>
      {icon && (
        <span
          aria-hidden
          className="mb-4 flex size-14 items-center justify-center rounded-full bg-light-green text-brand-dark md:bg-white/15 md:text-white"
        >
          {icon}
        </span>
      )}
      <h1 className="text-[28px] leading-9 font-bold tracking-[-0.4px] md:text-4xl md:leading-11">{title}</h1>
      {subtitle && (
        <p className="mt-1.5 text-sm break-words text-muted-foreground md:mt-3 md:text-base md:text-white/80">
          {subtitle}
        </p>
      )}
      {children}
    </div>
  );
}
