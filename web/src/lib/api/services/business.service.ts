import { apiClient, resolveMediaUrl } from "../client";

// One day of opening hours. day_of_week: 0 = Sunday ... 6 = Saturday; times are "HH:MM".
export interface BusinessHour {
  day_of_week: number;
  open_time: string | null;
  close_time: string | null;
  is_closed: boolean;
}

// Body of POST /businesses/register (same fields as the mobile app; rules live in
// backend/src/modules/businesses/business.validation.js). Only what the web sends so far.
export interface RegisterBusinessPayload {
  business_name: string;
  category_id: string;
  business_type: "goodwill" | "incentivised";
  inhouse_referral: boolean;
  // The rest are optional. When a business already exists the server overwrites every field it is
  // given (and clears the ones left out), so callers that edit must send the saved values back.
  description?: string;
  phone?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  inhouse_referral_url?: string;
  // Opening hours (leave out to keep the saved ones).
  hours?: BusinessHour[];
  // Code from an "invite a business" link: makes the person who invited a member of this business.
  invite_code?: string;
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

// What GET /businesses/me returns for the signed-in owner (only the fields the website uses).
export interface MyBusinessDetails {
  id: string;
  name: string;
  business_type: "goodwill" | "incentivised";
  category_id: string | null;
  description: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  inhouse_referral: boolean;
  inhouse_referral_url: string | null;
  logo_url: string | null;
  cover_url: string | null;
  onboarding_complete: boolean;
  hours: BusinessHour[];
}

// The signed-in person's business, or null when they have none yet (the server answers "not found").
export async function fetchMyBusinessDetails(): Promise<MyBusinessDetails | null> {
  const result = await apiClient.get<MyBusinessDetails>("/businesses/me");
  if (!result.success) {
    if (/not found/i.test(result.error ?? "")) return null;
    throw new Error(result.error ?? "Could not load your business");
  }
  return result.data
    ? { ...result.data, logo_url: resolveMediaUrl(result.data.logo_url), cover_url: resolveMediaUrl(result.data.cover_url), hours: result.data.hours ?? [] }
    : null;
}

// Uploads one picture file for the business (multipart). The app uses one picture for both the logo and the cover.
async function uploadBusinessPicture(businessId: string, kind: "logo" | "photo", file: File): Promise<void> {
  const form = new FormData();
  form.append(kind, file, file.name);
  const result = await apiClient.post(`/businesses/${encodeURIComponent(businessId)}/${kind}`, form, {
    // Lets the browser add the multipart boundary itself.
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!result.success) throw new Error(result.error ?? "Could not upload your photo");
}

// Sets the business photo (logo and cover are the same picture).
export async function uploadBusinessPhoto(businessId: string, file: File): Promise<void> {
  await uploadBusinessPicture(businessId, "logo", file);
  await uploadBusinessPicture(businessId, "photo", file);
}

// Removes the business photo (logo and cover together).
export async function removeBusinessPhoto(businessId: string): Promise<void> {
  const result = await apiClient.delete(`/businesses/${encodeURIComponent(businessId)}/photo`);
  if (!result.success) throw new Error(result.error ?? "Could not remove the photo");
}
