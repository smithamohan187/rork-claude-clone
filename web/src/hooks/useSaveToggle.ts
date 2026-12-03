"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toPlainMessage } from "@/lib/errors";

// What the cached item (offer, event or post) must have for the Save button to work.
interface Saveable {
  is_saved: boolean;
}

// Save / un-save for one offer, event or post. `send` is the service call for that kind of item
// (it answers with the new state). The button changes straight away and goes back if the server refuses.
export function useSaveToggle(itemKey: readonly unknown[], send: () => Promise<boolean>) {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: send,
    onMutate: async () => {
      setErrorMessage(null);
      await queryClient.cancelQueries({ queryKey: itemKey });
      const previous = queryClient.getQueryData<Saveable>(itemKey);
      if (previous) queryClient.setQueryData<Saveable>(itemKey, { ...previous, is_saved: !previous.is_saved });
      return { previous };
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<Saveable | undefined>(itemKey, (old) => (old ? { ...old, is_saved: saved } : old));
    },
    onError: (err, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(itemKey, context.previous);
      setErrorMessage(toPlainMessage(err, "Could not save this. Please try again."));
    },
  });

  return {
    toggle: () => {
      if (!mutation.isPending) mutation.mutate();
    },
    isBusy: mutation.isPending,
    errorMessage,
    clearError: () => setErrorMessage(null),
  };
}
