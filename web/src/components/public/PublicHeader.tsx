import Image from "next/image";
import Link from "next/link";

// Top bar for public pages (signed-out visitors): logo linking to the home page, and Sign in / Sign up links.
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-3 px-4 md:px-6">
        <Link
          href="/"
          className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Image src="/images/touchpoints-logo.png" alt="" width={72} height={72} className="size-9 rounded-[10px]" />
          <span className="text-lg font-bold text-brand-dark">TouchPoints</span>
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link
            href="/sign-in"
            className="flex min-h-11 cursor-pointer items-center rounded-full border border-brand-dark/40 px-4 text-[15px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="hidden min-h-11 cursor-pointer items-center rounded-full bg-brand-dark px-4 text-[15px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 sm:flex"
          >
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}
