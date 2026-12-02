"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchBusinessCategories, fetchCategories } from "@/lib/api/services/categories.service";

// Loads the interest categories and keeps them cached while the visitor is on the site.
export function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
}

// Loads the business categories (a separate list from the interests above).
export function useBusinessCategories() {
  return useQuery({ queryKey: ["business-categories"], queryFn: fetchBusinessCategories });
}
