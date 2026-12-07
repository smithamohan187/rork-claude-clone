import Link from "next/link";

const LINKS = [
  { href: "/privacy-policy", label: "Privacy" },
  { href: "/terms-conditions", label: "Terms" },
  { href: "/help-support", label: "Help" },
];

// Small footer with the legal and help links, shown at the bottom of public pages.
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-hairline bg-white">
      <nav
        aria-label="Footer"
        className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-center gap-x-1 gap-y-1 px-4 py-3 text-[13px] text-muted-foreground md:px-6"
      >
        {LINKS.map((link, i) => (
          <span key={link.href} className="flex items-center gap-1">
            {i > 0 ? <span aria-hidden>·</span> : null}
            <Link
              href={link.href}
              className="flex min-h-11 cursor-pointer items-center rounded-md px-2 font-medium outline-none transition hover:text-brand-dark hover:underline focus-visible:ring-2 focus-visible:ring-primary"
            >
              {link.label}
            </Link>
          </span>
        ))}
      </nav>
    </footer>
  );
}
