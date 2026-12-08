"use client";

import Link from "next/link";
import { ChevronRight, KeyRound, Smartphone, type LucideIcon } from "lucide-react";
import { SuccessNotice } from "@/components/auth/FormParts";
import { useToast } from "@/hooks/useToast";
import { SectionLabel, SettingsPage, SETTINGS_CARD } from "./SettingsParts";

interface Row {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: string;
}

// The rows, with the app's words and colours (app/privacy-security.tsx).
const ACCOUNT_SECURITY: Row[] = [
  { title: "Change Password", description: "Update your account password", href: "/settings/change-password", icon: KeyRound, color: "#00B246" },
  { title: "Active Sessions", description: "Manage your logged-in devices", href: "/settings/active-sessions", icon: Smartphone, color: "#3B82F6" },
];

// One row of the list: coloured icon, title, one line of help, arrow.
function SettingsRow({ row }: { row: Row }) {
  const Icon = row.icon;
  return (
    <li>
      <Link
        href={row.href}
        className="flex min-h-[68px] cursor-pointer items-center gap-3.5 rounded-[14px] px-3 py-3 outline-none transition hover:bg-light-green/50 focus-visible:ring-4 focus-visible:ring-primary/40"
      >
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
          style={{ backgroundColor: `${row.color}1F`, color: row.color }}
        >
          <Icon size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold">{row.title}</span>
          <span className="block text-[13px] leading-[18px] text-muted-foreground">{row.description}</span>
        </span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-placeholder" />
      </Link>
    </li>
  );
}

// "Privacy & Security" (web version of app/privacy-security.tsx): the list that opens Change Password
// and Active Sessions. The app's "Activity Status" switch is not here: in the app it
// only flips a value on the phone and is never saved, so showing it would pretend to do something.
// Works the same for personal and business accounts.
export function PrivacySecurityView() {
  const toast = useToast(true);
  return (
    <SettingsPage title="Privacy & Security" backHref="/profile" backLabel="Back to My Profile">
      <section aria-labelledby="sec-account">
        <div id="sec-account">
          <SectionLabel>Account Security</SectionLabel>
        </div>
        <ul className={`${SETTINGS_CARD} flex flex-col gap-1 !p-2 md:!p-3`}>
          {ACCOUNT_SECURITY.map((row) => (
            <SettingsRow key={row.title} row={row} />
          ))}
        </ul>
      </section>
      <SuccessNotice message={toast.message} />
    </SettingsPage>
  );
}
