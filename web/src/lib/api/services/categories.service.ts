import { apiClient } from "../client";

export interface Category {
  id: string;
  name: string;
}

// The categories a business can belong to (GET /categories/business).
export async function fetchBusinessCategories(): Promise<Category[]> {
  const result = await apiClient.get<Category[]>("/categories/business");
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Failed to fetch business categories");
  }
  return result.data;
}

// The interest categories a person can pick (GET /categories).
export async function fetchCategories(): Promise<Category[]> {
  const result = await apiClient.get<Category[]>("/categories");
  if (!result.success || !result.data) {
    throw new Error(result.error ?? "Failed to fetch categories");
  }
  return result.data;
}
