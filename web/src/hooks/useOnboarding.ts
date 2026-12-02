"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export type Role = "customer" | "business";

export type SlideId =
  | "welcome" | "subscribe" | "refer" | "earn" | "redeem" | "ready"
  | "biz-welcome" | "biz-discover-offers" | "biz-grow-loyalty" | "biz-ready";

// Slide order for each path — same as the mobile app.
const SLIDES: Record<Role, SlideId[]> = {
  customer: ["welcome", "subscribe", "refer", "earn", "redeem", "ready"],
  business: ["biz-welcome", "biz-discover-offers", "biz-grow-loyalty", "biz-ready"],
};

// All the state behind the home page: which role was picked and which slide is showing.
export function useOnboarding() {
  const router = useRouter();
  const { authLoading, isAuthenticated } = useAuth();
  const [role, setRole] = useState<Role | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // The sideways-scrolling strip that holds the slides.
  const trackRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);

  // A signed-in visitor should not see the role picker — send them to their account.
  useEffect(() => {
    if (!authLoading && isAuthenticated) router.replace("/dashboard");
  }, [authLoading, isAuthenticated, router]);

  // Next.js keeps this page alive (hidden) after you navigate away, but the browser forgets the
  // scroll position of hidden elements. Put the strip back on the right slide when we return.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: activeIndexRef.current * track.clientWidth, behavior: "instant" });
  }, []);

  // Smoothly scroll to a slide. The active index updates from the scroll event below.
  const scrollToSlide = useCallback((index: number) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  }, []);

  // Work out which slide is on screen (covers swipes as well as button clicks).
  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const index = Math.round(track.scrollLeft / track.clientWidth);
    activeIndexRef.current = index;
    setActiveIndex(index);
  }, []);

  // Start (or leave) a path, always from the first slide.
  const selectRole = useCallback((selected: Role | null) => {
    activeIndexRef.current = 0;
    setActiveIndex(0);
    setRole(selected);
  }, []);

  const slides = role ? SLIDES[role] : [];

  // Go forward one slide.
  const handleNext = () => {
    if (activeIndex < slides.length - 1) scrollToSlide(activeIndex + 1);
  };

  // Go back one slide, or back to the role picker from the first slide.
  const handleBack = () => {
    if (activeIndex > 0) scrollToSlide(activeIndex - 1);
    else selectRole(null);
  };

  return {
    isAuthenticated,
    role,
    slides,
    activeIndex,
    isLastSlide: activeIndex === slides.length - 1,
    // Where "Skip" and the final call-to-action lead.
    signUpHref: role === "business" ? "/business-sign-up" : "/sign-up",
    trackRef,
    handleScroll,
    handleNext,
    handleBack,
    selectRole,
  };
}
