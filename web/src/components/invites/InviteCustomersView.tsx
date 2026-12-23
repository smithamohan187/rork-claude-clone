"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, FileUp, Plus, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { inviteMessage, useInviteCustomers, type InviteTab } from "@/hooks/useInviteCustomers";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import { isValidEmail, isValidPhone } from "@/lib/csv";
import { InviteResults } from "./InviteResults";
import { SentInvites } from "./SentInvites";

const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";
const INPUT =
  "h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60";
const ADD_BUTTON =
  "flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-full px-4 text-[14px] font-semibold text-brand-dark outline-none hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40";
const REMOVE_BUTTON =
  "flex size-11 shrink-0 cursor-pointer items-center justify-center self-end rounded-full text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40";

const TABS: { key: InviteTab; label: string }[] = [
  { key: "email", label: "Email" },
  { key: "manual", label: "Manual" },
  { key: "csv", label: "Upload" },
];

// Small labelled input.
function Field({ id, label, ...props }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-muted-foreground">{label}</label>
      <input id={id} className={INPUT} {...props} />
    </div>
  );
}

// "Invite Customers" (web version of app/invite-customers.tsx), for business accounts. The app's Contacts
// tab (phone contacts) and sending text messages are not possible in a browser: invites are created here
// and each person's own link is sent by email from the results list (or copied).
export function InviteCustomersView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const inv = useInviteCustomers();

  useEffect(() => {
    // Customers do not invite customers: they go to their home page.
    if (!authLoading && user && !inv.isBusiness) router.replace("/feed");
  }, [authLoading, user, inv.isBusiness, router]);

  const name = inv.business.name;
  const preview = inviteMessage(name || "your business", "https://…/s/CI-XXXXXXXXXX");

  let composer;
  if (authLoading || !user || !inv.isBusiness || inv.business.isLoading) composer = <SectionLoading label="Loading your business" />;
  else if (inv.business.errorMessage) composer = <SectionError message={inv.business.errorMessage} onRetry={inv.business.retry} />;
  else {
    composer = (
      <>
        <div role="tablist" aria-label="How to add people" className="mb-5 flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`invite-tab-${t.key}`}
              aria-selected={inv.tab === t.key}
              aria-controls="invite-panel"
              onClick={() => inv.setTab(t.key)}
              className={`min-h-11 flex-1 cursor-pointer rounded-full px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40 ${
                inv.tab === t.key ? "bg-brand-dark text-white" : "bg-input-fill text-foreground hover:bg-light-green"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div id="invite-panel" role="tabpanel" aria-labelledby={`invite-tab-${inv.tab}`} className="flex flex-col gap-4">
          {inv.tab === "email" ? (
            <>
              <p className="text-[13px] text-muted-foreground">Enter the email addresses of customers you want to invite.</p>
              {inv.emailRows.map((row, i) => {
                const bad = row.email.trim() !== "" && !isValidEmail(row.email);
                return (
                  <div key={row.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                    <Field id={`${row.id}-name`} label={`Name (optional) ${i + 1}`} placeholder="Customer name" value={row.name} onChange={(e) => inv.updateEmail(row.id, "name", e.target.value)} />
                    <div className="min-w-0 flex-1">
                      <Field id={`${row.id}-email`} label="Email" type="email" inputMode="email" autoComplete="off" placeholder="customer@example.com" aria-invalid={bad || undefined} value={row.email} onChange={(e) => inv.updateEmail(row.id, "email", e.target.value)} />
                      {bad ? <p role="alert" className="mt-1 text-[13px] text-destructive">Enter a valid email address</p> : null}
                    </div>
                    <button type="button" onClick={() => inv.removeEmail(row.id)} disabled={inv.emailRows.length === 1} aria-label={`Remove row ${i + 1}`} className={REMOVE_BUTTON}>
                      <Trash2 size={18} aria-hidden />
                    </button>
                  </div>
                );
              })}
              <button type="button" onClick={inv.addEmail} disabled={inv.emailRows.length >= 20} className={ADD_BUTTON}>
                <Plus size={16} aria-hidden /> Add another
              </button>
            </>
          ) : null}

          {inv.tab === "manual" ? (
            <>
              <p className="text-[13px] text-muted-foreground">Add customers by hand with a phone number, an email, or both. People with a phone number get a message you can send by WhatsApp or text, or copy.</p>
              {inv.manualRows.map((row, i) => {
                const badPhone = row.phone.trim() !== "" && !isValidPhone(row.phone);
                const badEmail = row.email.trim() !== "" && !isValidEmail(row.email);
                return (
                  <div key={row.id} className="flex flex-col gap-2 md:flex-row md:items-start">
                    <Field id={`${row.id}-name`} label={`Name ${i + 1}`} placeholder="Customer name" value={row.name} onChange={(e) => inv.updateManual(row.id, "name", e.target.value)} />
                    <div className="min-w-0 flex-1">
                      <Field id={`${row.id}-phone`} label="Phone" type="tel" inputMode="tel" autoComplete="off" placeholder="+91 98765 43210" aria-invalid={badPhone || undefined} value={row.phone} onChange={(e) => inv.updateManual(row.id, "phone", e.target.value)} />
                      {badPhone ? <p role="alert" className="mt-1 text-[13px] text-destructive">Enter a valid phone number</p> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Field id={`${row.id}-email`} label="Email" type="email" inputMode="email" autoComplete="off" placeholder="customer@example.com" aria-invalid={badEmail || undefined} value={row.email} onChange={(e) => inv.updateManual(row.id, "email", e.target.value)} />
                      {badEmail ? <p role="alert" className="mt-1 text-[13px] text-destructive">Enter a valid email address</p> : null}
                    </div>
                    <button type="button" onClick={() => inv.removeManual(row.id)} disabled={inv.manualRows.length === 1} aria-label={`Remove row ${i + 1}`} className={REMOVE_BUTTON}>
                      <Trash2 size={18} aria-hidden />
                    </button>
                  </div>
                );
              })}
              <button type="button" onClick={inv.addManual} disabled={inv.manualRows.length >= 20} className={ADD_BUTTON}>
                <Plus size={16} aria-hidden /> Add another
              </button>
            </>
          ) : null}

          {inv.tab === "csv" ? (
            <>
              <p className="text-[13px] text-muted-foreground">
                Upload a CSV file with a header row: <strong>name</strong>, <strong>email</strong> and/or <strong>phone</strong> (up to 500 rows).
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-dark px-5 text-[14px] font-semibold text-white transition hover:bg-brand-dark/90 focus-within:ring-4 focus-within:ring-primary/40">
                  <FileUp size={16} aria-hidden />
                  Choose file
                  <input type="file" accept=".csv,text/csv,text/plain" className="sr-only" onChange={(e) => { inv.loadCsv(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                </label>
                <a
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent("name,email,phone\nAsha Rao,asha@example.com,\nRavi Kumar,,+919876543210\n")}`}
                  download="invite-customers-template.csv"
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-brand-dark hover:bg-light-green"
                >
                  <Download size={16} aria-hidden /> Download template
                </a>
                {inv.csvName ? <span className="text-[13px] text-muted-foreground">{inv.csvName}</span> : null}
              </div>
              {inv.csvNote ? <p role="alert" className="rounded-xl bg-error-tint px-3.5 py-2.5 text-[13px] text-destructive">{inv.csvNote}</p> : null}
              {inv.csvRows.length > 0 ? (
                <div className="overflow-x-auto rounded-xl ring-1 ring-hairline">
                  <table className="w-full min-w-[480px] text-left text-[13px]">
                    <caption className="sr-only">Rows in the file</caption>
                    <thead className="bg-input-fill text-muted-foreground">
                      <tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Phone</th><th className="px-3 py-2">Check</th></tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {inv.csvRows.slice(0, 50).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2">{r.name}</td><td className="px-3 py-2 break-all">{r.email}</td><td className="px-3 py-2">{r.phone}</td>
                          <td className={`px-3 py-2 font-semibold ${r.status === "valid" ? "text-brand-dark" : "text-destructive"}`}>{r.status === "valid" ? "OK" : r.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {inv.csvRows.length > 50 ? <p className="px-3 py-2 text-[12px] text-muted-foreground">Showing the first 50 of {inv.csvRows.length} rows.</p> : null}
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="mt-5 rounded-xl bg-input-fill p-4">
          <p className="mb-1 text-[12px] font-semibold text-muted-foreground">Message each person gets</p>
          <p className="text-[14px] leading-5 whitespace-pre-line text-foreground">{preview}</p>
        </div>

        {inv.submitError ? <p role="alert" className="mt-4 rounded-xl bg-error-tint px-3.5 py-2.5 text-[13px] text-destructive">{inv.submitError}</p> : null}
        <button
          type="button"
          onClick={inv.submit}
          disabled={inv.count === 0 || inv.submitting}
          className="mt-5 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[15px] font-bold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send size={16} aria-hidden />
          {inv.submitting ? "Creating invites…" : inv.count === 0 ? "Create invites" : `Create ${inv.count} invite${inv.count === 1 ? "" : "s"}`}
        </button>
      </>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to your dashboard"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">Invite Customers</h1>
          <p className="text-[13px] text-muted-foreground">{name ? `Invite people to subscribe to ${name}` : "Invite people to subscribe to your business"}</p>
        </div>
      </div>

      {inv.results ? <InviteResults results={inv.results} businessName={name} onClose={inv.clearResults} /> : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={CARD} aria-label="Add people to invite">{composer}</section>
        <SentInvites {...inv.history} onRetry={inv.history.retry} />
      </div>
    </main>
  );
}
