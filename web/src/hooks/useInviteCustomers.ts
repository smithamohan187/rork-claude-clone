"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  bulkCreateCustomerInvites,
  createCustomerInvite,
  fetchBusinessInvites,
  fetchMyBusiness,
} from "@/lib/api/services/invites.service";
import { checkCsvRows, isValidEmail, isValidPhone, parseCsv, type CsvPreviewRow } from "@/lib/csv";
import { toPlainMessage } from "@/lib/errors";

export type InviteTab = "email" | "manual" | "csv";
export type EmailRow = { id: string; name: string; email: string };
export type ManualRow = { id: string; name: string; phone: string; email: string };

// One line of "what happened": the invite exists now; `email` / `message` are what the owner sends.
export interface InviteResult {
  key: string;
  name: string;
  status: "created" | "duplicate" | "error";
  reason?: string;
  email?: string;
  phone?: string;
  url?: string;
}

// The same words the app uses.
export const inviteSubject = (business: string) => `Join ${business} on TouchPoints!`;
export const inviteMessage = (business: string, url: string) =>
  `You're invited to join ${business} on TouchPoints! Subscribe to earn points and unlock rewards.\n\n${url}`;

const MAX_ROWS = 20;
let counter = 0;
const nextId = () => `row-${++counter}`;
const emptyEmail = (): EmailRow => ({ id: nextId(), name: "", email: "" });
const emptyManual = (): ManualRow => ({ id: nextId(), name: "", phone: "", email: "" });

// Everything the "Invite Customers" page needs (web version of hooks/useInviteCustomers.ts and
// useCustomerInviteHistory.ts in the app, without the phone-contacts tab).
export function useInviteCustomers() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const viewer = user?.profile_id ?? "nobody";
  const isBusiness = user?.profile_type === "business";

  const business = useQuery({ queryKey: ["my-business", viewer], queryFn: fetchMyBusiness, enabled: isBusiness });
  const businessId = business.data?.id ?? null;
  const businessName = business.data?.name ?? "";

  const history = useQuery({
    queryKey: ["customer-invites", viewer, businessId],
    queryFn: () => fetchBusinessInvites(businessId as string),
    enabled: Boolean(businessId),
    staleTime: 0,
  });

  const [tab, setTab] = useState<InviteTab>("email");
  const [emailRows, setEmailRows] = useState<EmailRow[]>(() => [emptyEmail()]);
  const [manualRows, setManualRows] = useState<ManualRow[]>(() => [emptyManual()]);
  const [csvName, setCsvName] = useState("");
  const [csvRows, setCsvRows] = useState<CsvPreviewRow[]>([]);
  const [csvNote, setCsvNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<InviteResult[] | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validEmail = useMemo(() => emailRows.filter((r) => isValidEmail(r.email)), [emailRows]);
  const validManual = useMemo(
    () => manualRows.filter((r) => isValidPhone(r.phone) || isValidEmail(r.email)),
    [manualRows],
  );
  const validCsv = useMemo(() => csvRows.filter((r) => r.status === "valid"), [csvRows]);
  const count = tab === "email" ? validEmail.length : tab === "manual" ? validManual.length : validCsv.length;

  const updateEmail = useCallback((id: string, key: "name" | "email", value: string) => {
    setEmailRows((rows) => rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  }, []);
  const updateManual = useCallback((id: string, key: "name" | "phone" | "email", value: string) => {
    setManualRows((rows) => rows.map((r) => (r.id === id ? { ...r, [key]: value } : r)));
  }, []);
  const addEmail = useCallback(() => setEmailRows((rows) => (rows.length >= MAX_ROWS ? rows : [...rows, emptyEmail()])), []);
  const addManual = useCallback(() => setManualRows((rows) => (rows.length >= MAX_ROWS ? rows : [...rows, emptyManual()])), []);
  const removeEmail = useCallback((id: string) => setEmailRows((rows) => (rows.length === 1 ? rows : rows.filter((r) => r.id !== id))), []);
  const removeManual = useCallback((id: string) => setManualRows((rows) => (rows.length === 1 ? rows : rows.filter((r) => r.id !== id))), []);

  // Reads the chosen CSV file in the browser (nothing is uploaded until "Create invites").
  const loadCsv = useCallback(async (file: File | null) => {
    setCsvNote(null);
    if (!file) return;
    setCsvName(file.name);
    if (file.size > 1_000_000) {
      setCsvRows([]);
      setCsvNote("That file is too large (1 MB at most).");
      return;
    }
    const parsed = parseCsv(await file.text());
    if (parsed.headerError) {
      setCsvRows([]);
      setCsvNote(parsed.headerError);
      return;
    }
    setCsvRows(checkCsvRows(parsed.rows));
    if (parsed.rows.length === 0) setCsvNote("The file has no rows.");
    else if (parsed.truncated) setCsvNote("Only the first 500 rows are used.");
  }, []);

  // Creates the invites one by one, then lists what happened. Nothing is sent from here: each
  // person has their own link, which the owner sends from the results list.
  const submit = useCallback(async () => {
    if (!businessId || count === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    const out: InviteResult[] = [];
    try {
      if (tab === "email") {
        for (const row of validEmail) {
          const name = row.name.trim() || row.email;
          try {
            const res = await createCustomerInvite({ business_id: businessId, channel: "email", name, email: row.email.trim() });
            out.push(
              res.invite
                ? { key: row.id, name, status: "created", email: row.email.trim(), url: res.invite.url }
                : { key: row.id, name, status: "duplicate", reason: "Already invited" },
            );
          } catch (err) {
            out.push({ key: row.id, name, status: "error", reason: toPlainMessage(err, "Could not create the invite") });
          }
        }
      } else if (tab === "manual") {
        for (const row of validManual) {
          const name = row.name.trim() || row.email.trim() || row.phone.trim();
          try {
            const res = await createCustomerInvite({
              business_id: businessId,
              channel: "manual",
              name: row.name.trim() || undefined,
              phone: row.phone.trim() || undefined,
              email: row.email.trim() || undefined,
            });
            out.push(
              res.invite
                ? { key: row.id, name, status: "created", email: row.email.trim() || undefined, phone: row.phone.trim() || undefined, url: res.invite.url }
                : { key: row.id, name, status: "duplicate", reason: "Already invited" },
            );
          } catch (err) {
            out.push({ key: row.id, name, status: "error", reason: toPlainMessage(err, "Could not create the invite") });
          }
        }
      } else {
        const rows = await bulkCreateCustomerInvites({
          business_id: businessId,
          rows: validCsv.map((r) => ({ name: r.name, email: r.email || undefined, phone: r.phone || undefined })),
        });
        rows.forEach((r, i) => {
          const name = r.name || r.email || r.phone || "Row";
          const key = `csv-${i}`;
          if (r.status === "inserted") out.push({ key, name, status: "created", email: r.email || undefined, phone: r.phone || undefined, url: r.url });
          else if (r.status === "already-invited" || r.status === "skipped-duplicate")
            out.push({ key, name, status: "duplicate", reason: "Already invited" });
          else out.push({ key, name, status: "error", reason: r.reason ?? "Not valid" });
        });
      }
    } catch (err) {
      setSubmitError(toPlainMessage(err, "Could not create the invites. Please try again."));
    }
    setResults(out);
    // Start over with empty boxes once something was created.
    if (out.some((r) => r.status === "created")) {
      setEmailRows([emptyEmail()]);
      setManualRows([emptyManual()]);
      setCsvName("");
      setCsvRows([]);
      setCsvNote(null);
    }
    queryClient.invalidateQueries({ queryKey: ["customer-invites"] });
    setSubmitting(false);
  }, [businessId, count, tab, validEmail, validManual, validCsv, queryClient]);

  return {
    isBusiness,
    business: { id: businessId, name: businessName, isLoading: isBusiness && business.isPending, errorMessage: business.isError ? toPlainMessage(business.error, "Could not load your business.") : null, retry: () => business.refetch() },
    history: { invites: history.data ?? [], isLoading: Boolean(businessId) && history.isPending, errorMessage: history.isError ? toPlainMessage(history.error, "Could not load the sent invites.") : null, retry: () => history.refetch() },
    tab,
    setTab,
    emailRows,
    manualRows,
    updateEmail,
    updateManual,
    addEmail,
    addManual,
    removeEmail,
    removeManual,
    csvName,
    csvRows,
    csvNote,
    loadCsv,
    count,
    submitting,
    submitError,
    results,
    clearResults: () => setResults(null),
    submit,
  };
}
