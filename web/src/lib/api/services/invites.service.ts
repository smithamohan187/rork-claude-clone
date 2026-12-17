import { apiClient } from "../client";

// ── Customer invites (a business inviting customers) ─────────────────────────
export type CustomerInviteChannel = "contact" | "email" | "manual" | "csv";
export type CustomerInviteStatus = "sent" | "registered" | "subscribed";

export interface CustomerInvite {
  id: string;
  channel: CustomerInviteChannel;
  invitee_identifier: string;
  invitee_email: string | null;
  invitee_name: string | null;
  referral_code: string;
  status: CustomerInviteStatus;
  created_at: string;
  registered_at: string | null;
  subscribed_at: string | null;
}

export interface CreateInviteResult {
  invite: (CustomerInvite & { url: string }) | null;
  duplicate?: boolean;
}

export interface BulkInviteRow {
  name?: string;
  email?: string;
  phone?: string;
}

export interface BulkInviteResultRow extends BulkInviteRow {
  status: "inserted" | "skipped-duplicate" | "already-invited" | "invalid";
  reason?: string;
  url?: string;
}

// The signed-in business (GET /businesses/me): its id and name.
export interface MyBusiness {
  id: string;
  name: string;
}

export async function fetchMyBusiness(): Promise<MyBusiness> {
  const result = await apiClient.get<MyBusiness>("/businesses/me");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your business");
  return result.data;
}

// One invite: the backend saves it and gives it its own link (the backend sends nothing itself).
export async function createCustomerInvite(payload: {
  business_id: string;
  channel: CustomerInviteChannel;
  name?: string;
  email?: string;
  phone?: string;
}): Promise<CreateInviteResult> {
  const result = await apiClient.post<CreateInviteResult>("/invites/customer", payload);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not create the invite");
  return result.data;
}

// Many invites from a file. Never fails as a whole: every row comes back with its own status.
export async function bulkCreateCustomerInvites(payload: {
  business_id: string;
  rows: BulkInviteRow[];
}): Promise<BulkInviteResultRow[]> {
  const result = await apiClient.post<{ results: BulkInviteResultRow[] }>("/invites/customer/bulk", payload);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not create the invites");
  return result.data.results;
}

// Every invite sent for this business, newest first (owner only).
export async function fetchBusinessInvites(businessId: string): Promise<CustomerInvite[]> {
  const result = await apiClient.get<{ invites: CustomerInvite[] }>(`/invites/customer/business/${businessId}`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load the sent invites");
  return result.data.invites;
}

// ── Following an invite link (the person who was invited) ────────────────────
export interface ResolvedShareReferral {
  content_type: string;
  content_id: string;
  business_id: string;
}

// Turns a link code into what it points at (public: works before signing in). Null for an unknown code.
export async function resolveShareReferral(code: string): Promise<ResolvedShareReferral | null> {
  const result = await apiClient.post<ResolvedShareReferral>("/feed/share/resolve-share-referral", { referral_code: code });
  return result.success && result.data ? result.data : null;
}

export interface ResolvePendingInviteResult {
  matched: boolean;
  business: { id: string; name: string } | null;
  welcomePoints: number;
}

// Right after signing up or in with a customer-invite code: subscribes the new customer to the
// business that invited them and credits any welcome points.
export async function resolvePendingInvite(code: string): Promise<ResolvePendingInviteResult> {
  const result = await apiClient.post<ResolvePendingInviteResult>("/invites/customer/resolve-pending", {
    customer_invite_code: code,
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not join the business");
  return result.data;
}

export interface ScanSubscribeResult {
  alreadySubscribed: boolean;
  isOwner: boolean;
  business: { id: string; name: string };
  welcomePoints: number;
}

// A business's "scan to subscribe" QR link, after signing in: subscribes (once) and credits any welcome points.
export async function scanSubscribeToBusiness(businessId: string): Promise<ScanSubscribeResult> {
  const result = await apiClient.post<ScanSubscribeResult>("/subscriptions/scan-subscribe", { business_id: businessId });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not subscribe");
  return result.data;
}
