"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { getSavedStatus, saveBusiness, unsaveBusiness } from "@/lib/api/services/savedBusiness.service";

// Bookmark on/off for one business. Like the app, the heart changes straight away and goes back
// (with a message) if the server refuses. `enabled` is false for owners, who have no bookmark button.
export function useSavedBusiness(businessId: string, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const key = ["saved-business", viewer, businessId];
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const statusQuery = useQuery({ queryKey: key, queryFn: () => getSavedStatus(businessId), enabled });

  const toggle = useMutation({
    mutationFn: async (save: boolean) => {
      if (save) await saveBusiness(businessId);
      else await unsaveBusiness(businessId);
    },
    // Show the new state at once and remember the old one in case we have to undo it.
    onMutate: async (save: boolean) => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<boolean>(key) ?? false;
      queryClient.setQueryData(key, save);
      return { previous };
    },
    onError: (_err, save, context) => {
      queryClient.setQueryData(key, context?.previous ?? !save);
      setErrorMessage(save ? "Could not save business. Please try again." : "Could not unsave business. Please try again.");
    },
  });

  const isSaved = statusQuery.data ?? false;
  return {
    isSaved,
    isSaving: toggle.isPending,
    errorMessage,
    clearError: () => setErrorMessage(null),
    toggle: () => {
      if (!toggle.isPending) toggle.mutate(!isSaved);
    },
  };
}
