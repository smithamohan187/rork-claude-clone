"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  fetchSubscribedBusinesses,
  unsubscribeFromBusiness,
  type SubscribedBusiness,
} from "@/lib/api/services/subscription.service";
import { toPlainMessage } from "@/lib/errors";

// Everything the "My Subscriptions" page needs (web version of hooks/useSubscribedBusinesses.ts in the app):
// the list, the search box, the category filter and Unsubscribe. `enabled` is false for business accounts.
export function useSubscribedBusinesses(enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const key = ["subscribed-businesses", viewer];

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({ queryKey: key, queryFn: fetchSubscribedBusinesses, enabled, staleTime: 0 });
  const businesses = useMemo(() => query.data ?? [], [query.data]);

  // Unsubscribe: the card disappears at once and comes back if the server says no.
  const unsubscribe = useMutation({
    mutationFn: unsubscribeFromBusiness,
    onMutate: async (businessId: string) => {
      setActionError(null);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<SubscribedBusiness[]>(key);
      queryClient.setQueryData<SubscribedBusiness[]>(key, (old) => (old ?? []).filter((b) => b.id !== businessId));
      return { previous };
    },
    onError: (err, _id, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      setActionError(toPlainMessage(err, "Could not unsubscribe. Please try again."));
    },
    onSettled: (_data, _err, businessId) => {
      // The list, the business page, the directory and the profile numbers must agree.
      queryClient.invalidateQueries({ queryKey: key });
      queryClient.invalidateQueries({ queryKey: ["subscription", viewer, businessId] });
      queryClient.invalidateQueries({ queryKey: ["business-profile", viewer, businessId] });
      queryClient.invalidateQueries({ queryKey: ["directory"] });
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  // "All" plus every category the customer follows.
  const categories = useMemo(
    () => ["All", ...new Set(businesses.map((b) => b.category_name).filter((c): c is string => Boolean(c)))],
    [businesses],
  );

  // If the chosen category no longer has any business (after an unsubscribe) fall back to "All".
  const filter = categories.includes(activeFilter) ? activeFilter : "All";

  // Same rule as the app: category, then the search text in the name or description.
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return businesses.filter((b) => {
      if (filter !== "All" && b.category_name !== filter) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q);
    });
  }, [businesses, filter, searchQuery]);

  return {
    businesses,
    filtered,
    categories,
    activeFilter: filter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    isLoading: enabled && query.isPending,
    errorMessage: query.isError && !query.data ? toPlainMessage(query.error, "Could not load your subscriptions.") : null,
    retry: () => query.refetch(),
    unsubscribe: (businessId: string) => unsubscribe.mutate(businessId),
    actionError,
    clearActionError: () => setActionError(null),
  };
}
