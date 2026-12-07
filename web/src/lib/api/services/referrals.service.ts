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

// Everyone connected to you through an invite, in both directions.
export async function fetchMyReferrals(): Promise<CombinedReferral[]> {
  const result = await apiClient.get<{ referrals: CombinedReferral[] }>("/referrals/mine", {
    query: { direction: "all" },
  });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your referrals");
  return result.data.referrals ?? [];
}
