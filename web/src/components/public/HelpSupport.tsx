"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, FileText, Lock, Mail, Phone, Search, type LucideIcon } from "lucide-react";

interface Faq {
  id: string;
  question: string;
  answer: string;
}

// Wording copied word for word from the mobile app (app/help-support.tsx).
const FAQS: Faq[] = [
  {
    id: "earn_points",
    question: "How do I earn points?",
    answer:
      "You earn points by subscribing to a business, referring friends after they make a purchase, and sharing offers. Each business sets their own point values.",
  },
  {
    id: "redeem_points",
    question: "How do I redeem my points?",
    answer:
      "Go to your Rewards Dashboard, choose a business, tap Redeem, and confirm when you are at the store. A 30-minute coupon will be generated.",
  },
  {
    id: "coupon_expired",
    question: "Why did my coupon expire?",
    answer:
      "Coupons are valid for 30 minutes from the moment you confirm redemption. Make sure you are at the store before redeeming.",
  },
  {
    id: "referral_system",
    question: "How does the referral system work?",
    answer:
      'Visit a Business Profile you are subscribed to and tap "Invite a Friend". Points are credited to both of you only after your friend makes their first purchase at that business.',
  },
  {
    id: "change_subscription",
    question: "How do I change my subscription to a business?",
    answer: 'Go to the Business Profile and tap "Subscribed" to unsubscribe. You can re-subscribe at any time.',
  },
  {
    id: "points_missing",
    question: "My points are not showing. What do I do?",
    answer: "Points may take a few minutes to reflect. If the issue persists, contact our support team.",
  },
];

// Shared look for the two white section cards.
const CARD = "overflow-hidden rounded-[20px] bg-white shadow-[0_2px_8px_rgb(0_0_0/0.08)]";

// One contact card (email or phone) with a coloured icon.
function ContactCard({
  href,
  icon: Icon,
  color,
  label,
  detail,
}: {
  href: string;
  icon: LucideIcon;
  color: string;
  label: string;
  detail: string;
}) {
  return (
    <a
      href={href}
      className={`${CARD} flex min-h-11 cursor-pointer items-center gap-4 p-4 outline-none transition hover:shadow-[0_6px_18px_rgb(0_0_0/0.16)] focus-visible:ring-2 focus-visible:ring-primary md:p-5`}
    >
      <span
        aria-hidden
        className="flex size-12 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}14`, color }}
      >
        <Icon className="size-6" />
      </span>
      <span className="min-w-0">
        <span className="block text-[16px] font-semibold text-foreground">{label}</span>
        <span className="block break-words text-[13px] text-muted-foreground">{detail}</span>
      </span>
    </a>
  );
}

// One row in the App Info list (links to another public page).
function InfoRow({
  href,
  icon: Icon,
  color,
  title,
  desc,
}: {
  href: string;
  icon: LucideIcon;
  color: string;
  title: string;
  desc: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 outline-none transition hover:bg-light-green/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary md:px-5"
    >
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}14`, color }}
      >
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-foreground">{title}</span>
        <span className="block text-[13px] text-muted-foreground">{desc}</span>
      </span>
      <ChevronRight aria-hidden className="size-[18px] shrink-0 text-muted-foreground/70" />
    </Link>
  );
}

// Help & Support page: search box, contact options, FAQ list and links to the legal pages.
export function HelpSupport() {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  // Same search as the app: the words can be in the question or in the answer.
  const q = query.trim().toLowerCase();
  const shown = q ? FAQS.filter((f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)) : FAQS;

  return (
    <main className="flex-1">
      <div className="bg-brand-dark">
        <div className="mx-auto w-full max-w-[1000px] px-4 pb-8 pt-8 md:px-6 md:pb-10 md:pt-10">
          <h1 className="text-[26px] font-bold text-white md:text-[30px]">Help &amp; Support</h1>
          <div className="relative mt-5 max-w-[560px]">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for help..."
              aria-label="Search for help"
              className="h-12 w-full rounded-full bg-white pl-12 pr-4 text-[15px] text-foreground outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-white/40"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-8 px-4 pb-12 pt-8 md:px-6">
        <section aria-labelledby="quick-help">
          <h2 id="quick-help" className="mb-3 text-[18px] font-bold text-foreground">
            Quick Help
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ContactCard
              href="mailto:support@touchpoint.app?subject=Help%20Request"
              icon={Mail}
              color="#0D9488"
              label="Email Support"
              detail="support@touchpoint.app"
            />
            <ContactCard
              href="tel:+18001234567"
              icon={Phone}
              color="#F59E0B"
              label="Call Us"
              detail="+1 (800) 123-4567 · Available Mon–Fri, 9 AM – 6 PM EST"
            />
          </div>
        </section>

        <section aria-labelledby="faq">
          <h2 id="faq" className="mb-3 text-[18px] font-bold text-foreground">
            Frequently Asked Questions
          </h2>
          <div className={CARD}>
            {shown.length === 0 ? (
              <p className="px-5 py-8 text-center text-[15px] text-muted-foreground">No results found for &quot;{query}&quot;</p>
            ) : (
              shown.map((faq, i) => {
                const open = openId === faq.id;
                return (
                  <div key={faq.id} className={i > 0 ? "border-t border-hairline" : ""}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`faq-${faq.id}`}
                        onClick={() => setOpenId(open ? null : faq.id)}
                        className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-left text-[15px] font-semibold text-foreground outline-none transition hover:bg-light-green/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary md:px-5"
                      >
                        {faq.question}
                        <ChevronDown
                          aria-hidden
                          className={`size-[18px] shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                        />
                      </button>
                    </h3>
                    <div id={`faq-${faq.id}`} hidden={!open} className="px-4 pb-4 md:px-5">
                      <p className="text-[14px] leading-6 text-muted-foreground">{faq.answer}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section aria-labelledby="app-info">
          <h2 id="app-info" className="mb-3 text-[18px] font-bold text-foreground">
            App Info
          </h2>
          <div className={`${CARD} divide-y divide-hairline`}>
            <InfoRow href="/terms-conditions" icon={FileText} color="#1A5C35" title="Terms & Conditions" desc="Read our terms of service" />
            <InfoRow href="/privacy-policy" icon={Lock} color="#0D9488" title="Privacy Policy" desc="How we handle your data" />
          </div>
        </section>
      </div>
    </main>
  );
}
