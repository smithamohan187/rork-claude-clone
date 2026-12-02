"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchBusinessProfile,
  fetchRatingBreakdown,
  fetchReviews,
  fetchRewardConfig,
  type BusinessHour,
} from "@/lib/api/services/businessProfile.service";
import { toPlainMessage } from "@/lib/errors";

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// "09:00:00" becomes "9:00 AM".
function formatClock(value: string | null): string {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h)) return value;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m ?? 0).padStart(2, "0")} ${suffix}`;
}

// One line per day, Monday first, e.g. { day: "Monday", text: "9:00 AM - 6:00 PM" }.
export function formatHours(hours: BusinessHour[]): { day: string; text: string }[] {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((d) => hours.find((h) => h.day_of_week === d))
    .filter((h): h is BusinessHour => Boolean(h))
    .map((h) => ({
      day: DAY_NAMES[h.day_of_week],
      text: h.is_closed ? "Closed" : `${formatClock(h.open_time)} - ${formatClock(h.close_time)}`,
    }));
}

// Data for the business profile page (signed-in visitors only; the page waits for sign-in first).
// Loads the business, its rewards and its reviews, and works out whether the visitor owns it.
export function useBusinessProfile(id: string) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";

  const profileQuery = useQuery({
    queryKey: ["business-profile", viewer, id],
    queryFn: () => fetchBusinessProfile(id),
  });
  const business = profileQuery.data ?? null;

  // The extra sections only load once the business itself is known to be visible.
  const rewardsQuery = useQuery({
    queryKey: ["business-rewards", id],
    queryFn: () => fetchRewardConfig(id),
    enabled: Boolean(business),
  });
  const reviewsQuery = useQuery({
    queryKey: ["business-reviews", id],
    queryFn: async () => {
      const [reviews, breakdown] = await Promise.all([fetchReviews(id), fetchRatingBreakdown(id)]);
      return { reviews, breakdown };
    },
    enabled: Boolean(business),
  });

  const address = business
    ? [business.address, business.city, business.state, business.country].filter(Boolean).join(", ")
    : "";

  return {
    business,
    address,
    hours: business ? formatHours(business.hours) : [],
    isOwner: Boolean(business && user && user.user_id === business.owner_user_id),
    isLoading: profileQuery.isPending,
    errorMessage: profileQuery.isError ? toPlainMessage(profileQuery.error, "Could not load this business.") : null,
    retry: () => profileQuery.refetch(),
    rewards: rewardsQuery.data ?? null,
    rewardsLoading: rewardsQuery.isPending && rewardsQuery.fetchStatus !== "idle",
    rewardsError: rewardsQuery.isError ? toPlainMessage(rewardsQuery.error, "Could not load rewards.") : null,
    reviews: reviewsQuery.data?.reviews ?? [],
    breakdown: reviewsQuery.data?.breakdown ?? [],
    reviewsLoading: reviewsQuery.isPending && reviewsQuery.fetchStatus !== "idle",
    reviewsError: reviewsQuery.isError ? toPlainMessage(reviewsQuery.error, "Could not load reviews.") : null,
  };
}
