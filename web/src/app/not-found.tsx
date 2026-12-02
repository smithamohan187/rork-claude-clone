import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

// Site-wide 404 page (web version of app/+not-found.tsx). Plain white like the mobile
// screen: a title and a link back home. Shown for any address that does not exist.
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-white px-5 py-12">
      <div className="flex w-full max-w-[960px] flex-col items-center gap-8 text-center lg:flex-row lg:justify-between lg:gap-16 lg:text-left">
        {/* Big 404 in the light-green tint, with the logo above it. */}
        <div className="flex flex-col items-center gap-4 lg:items-start">
          <Image
            src="/images/touchpoints-logo.png"
            alt="TouchPoints"
            width={120}
            height={120}
            className="h-auto w-20 rounded-[20px] md:w-24"
            priority
          />
          <p
            aria-hidden
            className="text-[length:96px] leading-none font-bold text-light-green md:text-[length:160px]"
          >
            404
          </p>
        </div>

        <div className="flex max-w-[440px] flex-col items-center gap-3 lg:items-start">
          <h1 className="text-[26px] font-bold text-foreground md:text-[30px]">
            This screen doesn&apos;t exist.
          </h1>
          <p className="text-[15px] text-muted-foreground">
            The page you are looking for may have moved, or the address may be wrong.
          </p>
          <Link
            href="/"
            className="mt-4 flex h-[52px] w-full max-w-[280px] cursor-pointer items-center justify-center rounded-full bg-brand-dark px-8 text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-brand-dark/30 lg:w-auto"
          >
            Go to home screen!
          </Link>
        </div>
      </div>
    </main>
  );
}
