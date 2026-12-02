import type { StrengthLevel } from "@/lib/authRules";

const LEVELS: Record<StrengthLevel, { label: string; bar: string; text: string }> = {
  0: { label: "", bar: "bg-strength-empty", text: "" },
  1: { label: "Weak", bar: "bg-destructive", text: "text-destructive" },
  2: { label: "Fair", bar: "bg-gold", text: "text-gold" },
  3: { label: "Good", bar: "bg-strength-good", text: "text-strength-good" },
  4: { label: "Strong", bar: "bg-primary", text: "text-primary" },
};

// The four-part bar and word under the password box.
export function PasswordStrength({ strength }: { strength: StrengthLevel }) {
  const level = LEVELS[strength];

  return (
    <div className="mt-2.5">
      <div aria-hidden className="flex gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-[5px] flex-1 rounded-full transition-colors ${
              step <= strength ? level.bar : "bg-strength-empty"
            }`}
          />
        ))}
      </div>
      <p aria-live="polite" className={`mt-1.5 pl-0.5 text-xs font-semibold ${level.text}`}>
        <span className="sr-only">Password strength: </span>
        {level.label}
      </p>
    </div>
  );
}
