import { apiClient } from "../client";

// The visitor's own review of a business (same fields as the app's UserReview).
export interface MyReview {
  id: string;
  rating: number;
  review_text: string | null;
  updated_at: string;
}

// Loads the signed-in profile's own review for a business. Null when they have not rated it yet.
export async function fetchMyReview(businessId: string): Promise<MyReview | null> {
  const result = await apiClient.get<{ review: MyReview | null }>("/reviews/me", {
    query: { business_id: businessId },
  });
  if (!result.success) throw new Error(result.error ?? "Failed to load your rating");
  return result.data?.review ?? null;
}

// Saves a new review or overwrites the old one (the backend only keeps one per person per business).
// Only active subscribers are allowed; the backend answers 403 "Must be subscribed..." otherwise.
export async function submitReview(businessId: string, rating: number, reviewText: string): Promise<void> {
  const result = await apiClient.post("/reviews", {
    business_id: businessId,
    rating,
    review_text: reviewText,
  });
  if (!result.success) throw new Error(result.error ?? "Failed to submit rating");
}

// Removes the visitor's own review.
export async function deleteReview(businessId: string): Promise<void> {
  const result = await apiClient.delete("/reviews", { query: { business_id: businessId } });
  if (!result.success) throw new Error(result.error ?? "Failed to remove rating");
}
