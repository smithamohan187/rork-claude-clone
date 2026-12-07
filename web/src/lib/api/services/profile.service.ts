import { apiClient } from "../client";

// One interest topic a person can pick (GET /profile/interests).
export interface InterestCategory {
  id: string;
  name: string;
  icon: string;
}

// The signed-in person's own profile (GET /profile/me).
export interface ProfileData {
  email: string;
  phone?: string | null;
  profile_id: string;
  display_name: string;
  avatar_url?: string | null;
  bio?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  profile_type: string;
  is_active: boolean;
  created_at: string;
  interests: InterestCategory[];
  subscribed_count: number;
  redeemed_count: number;
}

// Body of PUT /profile/me (rules live in backend/src/modules/profile/profile.validation.js).
export interface UpdateProfilePayload {
  display_name?: string;
  phone?: string;
  bio?: string;
  city?: string;
  state?: string;
  country?: string;
  interest_ids?: string[];
}

// A business two people both follow.
export interface MutualBusiness {
  id: string;
  name: string;
  logo_url: string | null;
}

// Another person's profile as the backend shows it (GET /profile/:profileId/public).
export interface PublicProfileData {
  profile_id: string;
  display_name: string;
  avatar_url: string | null;
  member_since: string;
  businesses_count: number;
  rewards_redeemed: number;
  mutual_businesses: MutualBusiness[];
}

// Loads the signed-in person's profile.
export async function fetchMyProfile(): Promise<ProfileData> {
  const result = await apiClient.get<ProfileData>("/profile/me");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load your profile");
  return result.data;
}

// Saves the profile's text fields and interests.
export async function updateMyProfile(payload: UpdateProfilePayload): Promise<ProfileData> {
  const result = await apiClient.put<ProfileData>("/profile/me", payload);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save your profile");
  return result.data;
}

// Uploads the picture file and returns its relative address (POST /profile/me/avatar-upload, multipart, field "avatar").
export async function uploadAvatarFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("avatar", file, file.name);
  const result = await apiClient.post<{ url: string }>("/profile/me/avatar-upload", form, {
    // Lets the browser add the multipart boundary itself.
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!result.success || !result.data?.url) throw new Error(result.error ?? "Could not upload your photo");
  return result.data.url;
}

// Stores the uploaded picture's address on the profile.
export async function saveAvatarUrl(relativeUrl: string): Promise<string> {
  const result = await apiClient.patch<{ avatar_url: string }>("/profile/me/avatar", { avatar_url: relativeUrl });
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not save your photo");
  return result.data.avatar_url;
}

// The list of interest topics.
export async function fetchInterestCategories(): Promise<InterestCategory[]> {
  const result = await apiClient.get<InterestCategory[]>("/profile/interests");
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load the interests");
  return result.data;
}

// Another person's public profile (only people who share a connection with you can be opened).
export async function fetchPublicProfile(profileId: string): Promise<PublicProfileData> {
  const result = await apiClient.get<PublicProfileData>(`/profile/${encodeURIComponent(profileId)}/public`);
  if (!result.success || !result.data) throw new Error(result.error ?? "Could not load this profile");
  return result.data;
}
