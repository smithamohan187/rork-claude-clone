"use client";

import { useState } from "react";
import { CheckCircle, Copy } from "lucide-react";

// "Copy" button for a coupon code. Says "Copied" for two seconds; stays quiet if the browser refuses.
export function CopyCodeButton({ code, className = "" }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  // Puts the code on the clipboard.
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not allowed here: the code is still visible and can be selected by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-brand-dark px-4 text-[13px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 ${className}`}
    >
      {copied ? <CheckCircle size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
