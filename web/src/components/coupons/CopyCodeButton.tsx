"use client";

import { useState } from "react";
import { CheckCircle, Copy } from "lucide-react";
import { copyText } from "@/lib/clipboard";

// "Copy" button for a code or a link. Says "Copied" for two seconds; if the browser refuses both
// ways of copying it says "Copy failed" so the visitor knows to select the text by hand.
export function CopyCodeButton({
  code,
  label = "Copy",
  className = "",
}: {
  code: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  // Puts the text on the clipboard and shows the result for a moment.
  async function handleCopy() {
    const ok = await copyText(code);
    setState(ok ? "copied" : "failed");
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-brand-dark px-4 text-[13px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 ${className}`}
    >
      {state === "copied" ? <CheckCircle size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}
