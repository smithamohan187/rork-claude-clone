import { apiClient } from "../client";

export interface BusinessInviteCode {
  code: string;
  url: string;
}

// My own code and link for inviting a business (the same every time; created on first use).
export async function fetchBusinessInviteCode(): Promise<BusinessInviteCode> {
  const result = await apiClient.get<BusinessInviteCode>("/marketplace/my-referral-code");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your invite link");
  return result.data;
}
