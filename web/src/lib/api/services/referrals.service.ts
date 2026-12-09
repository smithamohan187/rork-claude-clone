import { apiClient } from "../client";

// One person you invited, or who invited you (GET /referrals/mine).
export interface CombinedReferral {
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
  direction: "joined_via_me" | "i_joined_via";
  joined_context: "touchpoints" | "business";
  business_name: string | null;
  joined_at: string;
  referral_code_used: string;
}

// Which side of an invite to list: everyone, people who joined through you, or who you joined through.
export type ReferralDirection = "all" | "joined_via_me" | "i_joined_via";

// The visitor's own invite code and the link that carries it (GET /referrals/my-code).
export interface MyReferralCode {
  code: string;
  url: string;
}

// Everyone connected to you through an invite. The server does the filtering and the search.
export async function fetchMyReferrals(direction: ReferralDirection = "all", search = ""): Promise<CombinedReferral[]> {
  const result = await apiClient.get<{ referrals: CombinedReferral[] }>("/referrals/mine", {
    query: { direction, search: search || undefined },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your referrals");
  return result.data.referrals ?? [];
}

// Your permanent invite code and link. The server creates the code the first time it is asked for.
export async function fetchMyReferralCode(): Promise<MyReferralCode> {
  const result = await apiClient.get<MyReferralCode>("/referrals/my-code");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your invite link");
  return result.data;
}
