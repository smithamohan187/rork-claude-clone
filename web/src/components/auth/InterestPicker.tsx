"use client";

import { LoaderCircle } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { AUTH_TEXT_LINK } from "./AuthControls";

type InterestPickerProps = {
  selected: string[];
  onToggle: (id: string) => void;
  error?: string;
};

// "Areas of Interest": one tappable chip per category from the backend.
export function InterestPicker({ selected, onToggle, error }: InterestPickerProps) {
  const { data, isPending, isError, isFetching, refetch } = useCategories();

  return (
    <fieldset className="mb-3.5 min-w-0">
      <legend className="text-[13px] font-semibold">
        Areas of Interest <span className="text-xs font-normal text-placeholder">(Optional)</span>
      </legend>
      <p className="mt-1.5 pl-0.5 text-xs text-muted-foreground">Select all that apply</p>

      <div className="mt-2.5 flex flex-wrap gap-2">
        {isPending || (isError && isFetching) ? (
          <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
            <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
            Loading interests…
          </p>
        ) : isError ? (
          <p role="alert" className="text-xs text-muted-foreground">
            We couldn&apos;t load the list of interests. You can still create your account.{" "}
            <button
              type="button"
              onClick={() => refetch()}
              className={`cursor-pointer font-semibold ${AUTH_TEXT_LINK}`}
            >
              Try again
            </button>
          </p>
        ) : data.length === 0 ? (
          <p className="text-xs text-muted-foreground">There are no interests to choose from yet.</p>
        ) : (
          data.map((category) => {
            const isSelected = selected.includes(category.id);
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onToggle(category.id)}
                className={`cursor-pointer rounded-full border-[1.5px] px-3.5 py-2 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                  isSelected
                    ? "border-brand-dark bg-brand-dark text-white"
                    : "border-chip-border bg-chip-fill text-muted-foreground hover:border-brand-dark"
                }`}
              >
                {category.name}
              </button>
            );
          })
        )}
      </div>

      {error && (
        <p role="alert" className="mt-1.5 pl-0.5 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
