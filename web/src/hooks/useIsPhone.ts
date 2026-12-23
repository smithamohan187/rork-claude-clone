"use client";

import { useSyncExternalStore } from "react";

// True on a phone or tablet, false on a normal computer. Used to decide whether a "text message" (sms:) button can
// work: phones open their Messages app, computers usually have nothing to open.
// A touch screen as the main input (pointer: coarse) is the standard test. Some phone browsers do not report it
// reliably, so a phone or tablet name in the browser's description counts too.
const QUERY = "(pointer: coarse)";
const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile/i;

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const snapshot = () => window.matchMedia(QUERY).matches || MOBILE_UA.test(navigator.userAgent);

export function useIsPhone(): boolean {
  // The server cannot know, so the first paint assumes a computer and corrects itself in the browser.
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
