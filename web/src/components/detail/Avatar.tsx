"use client";

import { useState } from "react";
import { avatarColor } from "@/lib/contentFormat";

// Round picture of a person, or their first letter on a colour when there is no picture.
export function Avatar({ name, url, size = 36 }: { name: string | null; url: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  const label = name?.trim() || "User";
  if (url && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- backend-hosted picture; the backend host is not set up for next/image
      <img
        src={url}
        alt=""
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, backgroundColor: avatarColor(label), fontSize: size * 0.4 }}
      className="flex shrink-0 items-center justify-center rounded-full font-bold text-white"
    >
      {label.charAt(0).toUpperCase()}
    </span>
  );
}
