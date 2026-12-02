"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

// The two photo backgrounds used by the mobile app. "home" mirrors app/index.tsx,
// "auth" mirrors the sign-in / sign-up screens.
const VARIANTS = {
  home: {
    src: "https://images.unsplash.com/photo-1600093463592-8e36ae95ef56?w=800&q=90",
    overlay: "bg-home-overlay",
    // Fixed to one viewport: the onboarding screen scrolls inside its own slides.
    frame: "h-dvh flex-none overflow-hidden",
  },
  auth: {
    src: "/images/auth-bg.png",
    overlay: "bg-auth-overlay",
    // Grows with the page so a tall form can scroll.
    frame: "min-h-dvh flex-1",
  },
} as const;

type BackgroundScreenProps = {
  variant: keyof typeof VARIANTS;
  children: ReactNode;
};

// Full-screen photo with a tinted overlay, with the page content drawn on top.
export function BackgroundScreen({ variant, children }: BackgroundScreenProps) {
  const { src, overlay, frame } = VARIANTS[variant];
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    // bg-brand-dark is what shows while the photo loads, or if it fails to load.
    <div className={`relative isolate flex flex-col bg-brand-dark ${frame}`}>
      <div aria-hidden className="fixed inset-0 -z-10">
        {!photoFailed && (
          <Image
            src={src}
            alt=""
            fill
            // A landscape photo covering a tall phone screen is drawn wider than the screen,
            // so ask for enough pixels to cover the height too.
            sizes="max(100vw, 150vh)"
            loading="eager"
            fetchPriority="high"
            className="object-cover"
            onError={() => setPhotoFailed(true)}
          />
        )}
        <div className={`absolute inset-0 ${overlay}`} />
      </div>
      {children}
    </div>
  );
}
