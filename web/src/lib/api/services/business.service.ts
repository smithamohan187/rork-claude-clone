import { apiClient } from "../client";

// Body of POST /businesses/register (same fields as the mobile app; rules live in
// backend/src/modules/businesses/business.validation.js). Only what the web sends so far.
export interface RegisterBusinessPayload {
  business_name: string;
  category_id: string;
  business_type: "goodwill" | "incentivised";
  inhouse_referral: boolean;
}

export interface BusinessData {
  id: string;
  name: string;
  slug: string;
}

// Adds a business to the signed-in account and makes it the active profile.
// Calling it again updates the same business, so it is safe to retry.
export async function registerBusiness(payload: RegisterBusinessPayload): Promise<BusinessData> {
  const result = await apiClient.post<BusinessData>("/businesses/register", payload);
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Failed to register business");
  }
  return result.data;
}

// Turns on the business's "setup done" flag. The mobile app sends owners without it back to
// "Create business profile". It does not tick the checklist's "Complete your profile" item.
export async function completeOnboarding(businessId: string): Promise<void> {
  const result = await apiClient.patch(`/businesses/${businessId}/onboarding-complete`);
  if (!result.success) {
    throw new Error(result.error ?? "Failed to finish business setup");
  }
}
