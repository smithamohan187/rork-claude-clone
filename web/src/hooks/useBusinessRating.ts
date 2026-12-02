"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/useAuth";
import { deleteReview, fetchMyReview, submitReview } from "@/lib/api/services/review.service";
import { toPlainMessage } from "@/lib/errors";

// Same rules as the backend (reviews.validation.js): 1 to 5 stars, optional text up to 300 characters.
export const REVIEW_MAX_LENGTH = 300;
const schema = z.object({
  rating: z.number({ error: "Please choose a star rating." }).int().min(1, "Please choose a star rating.").max(5),
  review_text: z.string().max(REVIEW_MAX_LENGTH, `Please keep your review under ${REVIEW_MAX_LENGTH} characters.`),
});
export type RatingFormValues = z.infer<typeof schema>;

// Turns a backend message into plain words (the backend says "Must be subscribed to review this business").
function friendly(err: unknown, fallback: string): string {
  const message = toPlainMessage(err, fallback);
  if (/subscribed/i.test(message)) return "Subscribe to this business to leave a rating.";
  return message;
}

// The visitor's own rating of one business: loads it, and lets them send, change or remove it.
// `enabled` is false for owners (they cannot rate their own business) and before the business is known.
export function useBusinessRating(businessId: string, enabled: boolean) {
  const { user } = useAuth();
  const viewer = user?.profile_id ?? "member";
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);

  const myQuery = useQuery({
    queryKey: ["my-review", viewer, businessId],
    queryFn: () => fetchMyReview(businessId),
    enabled,
  });
  const mine = myQuery.data ?? null;

  const form = useForm<RatingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { rating: 0, review_text: "" },
  });
  const { reset } = form;

  // Fill the form with the saved review once it is known (and again after it changes).
  useEffect(() => {
    if (myQuery.isSuccess) reset({ rating: mine?.rating ?? 0, review_text: mine?.review_text ?? "" });
  }, [myQuery.isSuccess, mine?.rating, mine?.review_text, reset]);

  // After any change, load the average, the bar chart, the review list and the header rating again.
  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["my-review", viewer, businessId] });
    queryClient.invalidateQueries({ queryKey: ["business-reviews", businessId] });
    queryClient.invalidateQueries({ queryKey: ["business-profile", viewer, businessId] });
    queryClient.invalidateQueries({ queryKey: ["directory"] });
  };

  const save = useMutation({
    mutationFn: (values: RatingFormValues) => submitReview(businessId, values.rating, values.review_text.trim()),
    onMutate: () => {
      setNotice(null);
      remove.reset();
    },
    onSuccess: () => {
      setNotice(mine ? "Your rating was updated." : "Thanks for rating!");
      refreshAll();
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteReview(businessId),
    onMutate: () => {
      setNotice(null);
      save.reset();
    },
    onSuccess: () => {
      setNotice("Your rating was removed.");
      refreshAll();
    },
  });

  const mutationError = save.isError ? save.error : remove.isError ? remove.error : null;

  return {
    form,
    mine,
    loading: enabled && myQuery.isPending,
    loadError: myQuery.isError ? toPlainMessage(myQuery.error, "Could not load your rating.") : null,
    retry: () => myQuery.refetch(),
    saving: save.isPending,
    removing: remove.isPending,
    notice,
    errorMessage: mutationError ? friendly(mutationError, "Something went wrong. Please try again.") : null,
    // Checks the form, sends it, and calls onSaved only when the server accepted it.
    submit: (onSaved: () => void) =>
      form.handleSubmit(async (values) => {
        try {
          await save.mutateAsync(values);
          onSaved();
        } catch {
          // The error is shown from save.error below.
        }
      }),
    remove: () => remove.mutate(),
  };
}
