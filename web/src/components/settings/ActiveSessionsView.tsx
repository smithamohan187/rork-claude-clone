"use client";

import { Clock, MapPin, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { SuccessNotice } from "@/components/auth/FormParts";
import { EmptyBox, SectionError } from "@/components/business-profile/parts";
import { timeAgo, useActiveSessions } from "@/hooks/useActiveSessions";
import type { AuthSession } from "@/lib/api/services/account.service";
import { ConfirmDialog, SectionLabel, SettingsPage, SettingsSkeleton, SETTINGS_CARD } from "./SettingsParts";

// The device's name: what the server stored when the device signed in.
function deviceName(s: AuthSession): string {
  return s.deviceInfo ?? "Unknown device";
}

// One session row: icon, name (with a "This device" tag when known), address, last active, Sign Out.
function SessionRow({ session, onSignOut }: { session: AuthSession; onSignOut: (s: AuthSession) => void }) {
  const isDesktop = (session.deviceInfo ?? "").toLowerCase().includes("web");
  const Icon = isDesktop ? Monitor : Smartphone;
  const lastActive = session.isCurrent ? "Active now" : timeAgo(session.createdAt);
  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-3 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
      <span
        aria-hidden
        className={`flex size-11 shrink-0 items-center justify-center rounded-[12px] ${
          session.isCurrent ? "bg-light-green text-brand-dark" : "bg-input-fill text-muted-foreground"
        }`}
      >
        <Icon size={20} />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[15px] font-semibold break-words">{deviceName(session)}</p>
          {session.isCurrent ? (
            <span className="flex items-center gap-1 rounded-full bg-light-green px-2 py-0.5 text-[11px] font-semibold text-brand-dark">
              <ShieldCheck size={12} aria-hidden />
              This device
            </span>
          ) : null}
        </div>
        {session.ipAddress ? (
          <p className="mt-1 flex items-center gap-1 text-[12px] text-muted-foreground">
            <MapPin size={12} aria-hidden />
            {session.ipAddress}
          </p>
        ) : null}
        <p className={`mt-1 flex items-center gap-1 text-[12px] ${session.isCurrent ? "text-primary" : "text-muted-foreground"}`}>
          <Clock size={12} aria-hidden />
          {lastActive}
        </p>
      </div>
      {session.isCurrent ? null : (
        <button
          type="button"
          onClick={() => onSignOut(session)}
          aria-label={`Sign out ${deviceName(session)}`}
          className="min-h-11 shrink-0 cursor-pointer rounded-[10px] border-[1.5px] border-destructive px-4 text-[13px] font-semibold text-destructive outline-none transition hover:bg-error-tint focus-visible:ring-4 focus-visible:ring-destructive/30"
        >
          Sign Out
        </button>
      )}
    </li>
  );
}

// "Active Sessions" (web version of app/active-sessions.tsx): the devices signed in to this account,
// each with a Sign Out button and the app's "Sign Out Device" question. When the server tells us which
// one is this browser, it is shown on its own as "Current Session"; otherwise all are listed together.
export function ActiveSessionsView() {
  const s = useActiveSessions();
  const current = s.sessions.filter((x) => x.isCurrent);
  const others = s.sessions.filter((x) => !x.isCurrent);

  return (
    <SettingsPage title="Active Sessions" backHref="/settings/privacy-security" backLabel="Back to Privacy & Security">
      {s.isLoading ? (
        <SettingsSkeleton label="Loading your sessions" />
      ) : s.error ? (
        <SectionError message={s.error} onRetry={s.retry} />
      ) : (
        <>
          {s.currentKnown ? (
            <section aria-labelledby="sess-current">
              <div id="sess-current">
                <SectionLabel>Current Session</SectionLabel>
              </div>
              <ul className={SETTINGS_CARD}>
                {current.map((x) => (
                  <SessionRow key={x.id} session={x} onSignOut={s.ask} />
                ))}
              </ul>
            </section>
          ) : null}

          {s.currentKnown && others.length === 0 ? (
            <EmptyBox
              icon={<ShieldCheck size={32} className="text-brand-dark" aria-hidden />}
              title="All clear!"
              hint="No other devices are signed in to your account."
            />
          ) : null}

          {others.length > 0 ? (
            <section aria-labelledby="sess-others">
              <div id="sess-others">
                <SectionLabel>{s.currentKnown ? "Other Devices" : "Signed-in devices"}</SectionLabel>
              </div>
              {!s.currentKnown ? (
                <p className="mb-3 text-[13px] leading-[18px] text-muted-foreground">
                  One of these is the browser you are using now. If you sign it out, you will be signed out here too.
                </p>
              ) : null}
              <ul className={`${SETTINGS_CARD} divide-y divide-hairline`}>
                {others.map((x) => (
                  <SessionRow key={x.id} session={x} onSignOut={s.ask} />
                ))}
              </ul>
            </section>
          ) : null}

          {s.sessions.length === 0 ? (
            <EmptyBox
              icon={<ShieldCheck size={32} className="text-brand-dark" aria-hidden />}
              title="No sessions found"
              hint="No signed-in devices were returned for your account."
            />
          ) : null}
        </>
      )}

      <ConfirmDialog
        open={s.target !== null}
        title="Sign Out Device"
        confirmLabel="Sign Out"
        busyLabel="Signing out..."
        busy={s.isRevoking}
        error={s.actionError}
        onClose={s.closeAsk}
        onConfirm={s.confirm}
      >
        <p>Sign out from &ldquo;{s.target ? deviceName(s.target) : ""}&rdquo;?</p>
        {s.target?.isCurrent ? (
          <p className="mt-2 font-semibold">This is the device you are using now, so you will be signed out here too.</p>
        ) : !s.currentKnown ? (
          <p className="mt-2">If this is the browser you are using now, you will be signed out here too.</p>
        ) : null}
      </ConfirmDialog>

      <SuccessNotice message={s.toastMessage} />
    </SettingsPage>
  );
}
