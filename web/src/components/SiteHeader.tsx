"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

// Small top bar for the public pages: logo, a link to the directory, and sign-in / sign-up
// buttons (or a Dashboard button when the visitor is already signed in).
// The full signed-in navigation comes later with the app shell.
export function SiteHeader() {
  const { isAuthenticated, authLoading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-6">
        <Link
          href="/"
          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Image
            src="/images/touchpoints-logo.png"
            alt="TouchPoints"
            width={72}
            height={72}
            className="size-9 rounded-[10px]"
          />
          <span className="hidden text-lg font-bold text-brand-dark min-[400px]:inline">TouchPoints</span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/businesses"
            className="hidden min-h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-semibold text-foreground outline-none transition hover:bg-light-green hover:text-brand-dark focus-visible:ring-2 focus-visible:ring-primary sm:flex"
          >
            Businesses
          </Link>
          {/* Hold the buttons back until we know if the visitor is signed in, so they do not flash. */}
          {authLoading ? null : isAuthenticated ? (
            <Link
              href="/dashboard"
              className="flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full bg-brand-dark px-4 text-[15px] sm:px-5 font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold text-brand-dark sm:px-4 outline-none transition hover:bg-light-green focus-visible:ring-2 focus-visible:ring-primary"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full bg-brand-dark px-4 text-[15px] sm:px-5 font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
