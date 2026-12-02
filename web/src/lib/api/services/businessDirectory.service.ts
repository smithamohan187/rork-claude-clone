import { apiClient, resolveMediaUrl } from "../client";

// One category chip (GET /businessdirectory/categories). `icon` is a MaterialCommunityIcons name.
export interface BusinessCategory {
  id: string;
  name: string;
  icon: string | null;
}

// One business card in the directory.
export interface BusinessDirectoryItem {
  id: string;
  name: string;
  business_type: string;
  city: string | null;
  logo_url: string | null; // already an absolute address (see fetchBusinessDirectory)
  category_name: string | null;
  category_icon: string | null;
  subscriber_count: number;
  avg_rating: number | null; // null until someone has rated the business
  rating_count: number;
  is_subscribed: boolean; // false unless the signed-in profile is subscribed
}

// One page of results. The backend returns 20 businesses per page.
export interface BusinessDirectoryResult {
  businesses: BusinessDirectoryItem[];
  total: number; // all matches, ignoring paging
  page: number;
}

// The backend sends counts and ratings as text ("25", "4.0"), so turn them into numbers here.
type RawBusiness = Omit<BusinessDirectoryItem, "subscriber_count" | "avg_rating" | "rating_count"> & {
  subscriber_count: number | string;
  avg_rating: number | string | null;
  rating_count: number | string;
};

// Loads one page of businesses, optionally filtered by name text and category name.
// The website only shows this to signed-in visitors (like the app); they also get is_subscribed.
export async function fetchBusinessDirectory(params: {
  search?: string;
  category?: string;
  page?: number;
}): Promise<BusinessDirectoryResult> {
  const result = await apiClient.get<{ businesses: RawBusiness[]; total: number; page: number }>(
    "/businessdirectory",
    {
      query: {
        search: params.search || undefined,
        category: params.category || undefined,
        page: params.page ?? 1,
      },
    },
  );
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Failed to load businesses");
  }
  const businesses = result.data.businesses.map((b) => ({
    ...b,
    logo_url: resolveMediaUrl(b.logo_url),
    subscriber_count: Number(b.subscriber_count) || 0,
    avg_rating: b.avg_rating == null ? null : Number(b.avg_rating),
    rating_count: Number(b.rating_count) || 0,
  }));
  return { businesses, total: result.data.total, page: result.data.page };
}

// Loads the category list used by the filter .
export async function fetchDirectoryCategories(): Promise<BusinessCategory[]> {
  const result = await apiClient.get<{ categories: BusinessCategory[] }>("/businessdirectory/categories");
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Failed to load categories");
  }
  return result.data.categories;
}
