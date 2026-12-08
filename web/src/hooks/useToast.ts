"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { takeWelcomeToast } from "@/lib/welcomeToast";

// A short message at the bottom of the page that fades after a few seconds.
// With `readQueued`, it also shows the one-time message another page left behind (see welcomeToast.ts).
export function useToast(readQueued = false) {
  const [message, setMessage] = useState<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Shows a message now and hides it again after 3.5 seconds.
  const show = useCallback((text: string) => {
    clearTimeout(hideTimer.current);
    setMessage(text);
    hideTimer.current = setTimeout(() => setMessage(null), 3500);
  }, []);

  // Read inside a timer so a dev-mode double run can't lose the queued message.
  useEffect(() => {
    if (!readQueued) return;
    const t = setTimeout(() => {
      const queued = takeWelcomeToast();
      if (queued) show(queued);
    }, 0);
    return () => clearTimeout(t);
  }, [readQueued, show]);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  return { message, show };
}
