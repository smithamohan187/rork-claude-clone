import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { describedBy, FieldFrame } from "./AuthField";

type AuthSelectProps = Omit<ComponentProps<"select">, "id"> & {
  id: string;
  label: ComponentProps<typeof FieldFrame>["label"];
  // The grey text shown until something is picked.
  placeholder: string;
  // True once a real option is picked.
  chosen: boolean;
  options: { id: string; name: string }[];
  error?: string;
};

// One labelled drop-down list that looks like the text inputs (the web version of the app's
// tap-to-open category list).
export function AuthSelect({
  id,
  label,
  placeholder,
  chosen,
  options,
  error,
  ...selectProps
}: AuthSelectProps) {
  return (
    <FieldFrame id={id} label={label} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error)}
        // Stretched under the arrow, so clicking the arrow opens the list too.
        className={`-mr-4 h-full min-w-0 flex-1 cursor-pointer appearance-none truncate rounded-[10px] bg-transparent pr-11 pl-4 text-base outline-none sm:text-[15px] ${
          // Before a pick the grey text below stands in, sized like the other placeholders.
          chosen ? "" : "text-transparent"
        }`}
        {...selectProps}
      >
        <option value="" className="text-foreground">
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option.id} value={option.id} className="text-foreground">
            {option.name}
          </option>
        ))}
      </select>
      {!chosen && (
        <span
          aria-hidden
          className="pointer-events-none absolute right-11 left-4 truncate text-sm text-placeholder sm:text-[15px]"
        >
          {placeholder}
        </span>
      )}
      <ChevronDown aria-hidden size={18} className="pointer-events-none absolute right-3.5 text-placeholder" />
    </FieldFrame>
  );
}
