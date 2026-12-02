import Link from "next/link";
import {
  BellRing,
  ChartLine,
  CircleStar,
  Gift,
  MapPinned,
  Megaphone,
  Rocket,
  Store,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { SlideId } from "@/hooks/useOnboarding";
import { ConfettiLayer, FadeIn, Heading, IconHalo, Pulsing, Subtext } from "./parts";

// The wording on these slides is fixed marketing copy, copied from app/index.tsx.

// Centres one slide's content in a readable column.
function SlideColumn({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-md flex-col items-center px-7 pt-12 pb-5 sm:justify-center sm:pt-4 sm:pb-4 [@media(max-height:700px)]:pt-3 [@media(max-height:700px)]:pb-3">
      {children}
    </div>
  );
}

// The pulsing icon at the top of a slide.
function SlideIcon({ icon, scaleTo, duration }: { icon: LucideIcon; scaleTo?: number; duration?: number }) {
  return (
    <Pulsing scaleTo={scaleTo} duration={duration}>
      <IconHalo icon={icon} />
    </Pulsing>
  );
}

// A welcome slide: icon, title, tagline and description, with confetti behind it.
function Welcome({ icon, title, tagline, body }: { icon: LucideIcon; title: string; tagline: string; body: string }) {
  return (
    <>
      <ConfettiLayer />
      <SlideColumn>
        <SlideIcon icon={icon} scaleTo={1.06} duration={1200} />
        <Heading>{title}</Heading>
        <p className="mb-2 text-center text-xl leading-[26px] font-extrabold tracking-[-0.4px] opacity-90">{tagline}</p>
        <Subtext>{body}</Subtext>
      </SlideColumn>
    </>
  );
}

// A vertical list of "emoji + label" rows, with an optional points badge.
function ActionList({ actions }: { actions: { emoji: string; label: string; points?: string }[] }) {
  return (
    <ul className="mt-2 flex w-full flex-col gap-1.5">
      {actions.map((a, i) => (
        <li key={a.label}>
          <FadeIn delay={200 + i * 140}>
            <div className="flex items-center gap-2.5 rounded-xl border-[0.5px] border-white/18 bg-white/12 px-3 py-[9px]">
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/18 text-lg">
                {a.emoji}
              </span>
              <span className="flex-1 text-[13px] font-semibold">{a.label}</span>
              {a.points && (
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-brand-dark">{a.points} pts</span>
              )}
            </div>
          </FadeIn>
        </li>
      ))}
    </ul>
  );
}

// A row of white chips above a two-column grid of benefit tiles.
function PerksAndGrid({ perks, grid }: { perks: string[]; grid: { emoji: string; label: string; sub: string }[] }) {
  return (
    <>
      <div className="flex flex-wrap justify-center gap-2">
        {perks.map((perk, i) => (
          <FadeIn key={perk} delay={250 + i * 220}>
            <span className="block rounded-full bg-white px-4 py-2 text-[13px] font-bold text-brand-dark">{perk}</span>
          </FadeIn>
        ))}
      </div>
      <ul className="mt-4 grid w-full grid-cols-2 gap-2">
        {grid.map((g, i) => (
          <li key={g.label}>
            <FadeIn delay={500 + i * 120} className="h-full">
              <div className="h-full min-h-[90px] rounded-[14px] border-[0.5px] border-white/20 bg-white/12 p-3.5">
                <span aria-hidden className="mb-1.5 block text-[22px]">{g.emoji}</span>
                <p className="text-[13px] font-bold">{g.label}</p>
                <p className="mt-0.5 text-[11px] leading-[14px] text-white/75">{g.sub}</p>
              </div>
            </FadeIn>
          </li>
        ))}
      </ul>
    </>
  );
}

// The final slide of either path: bullet points, the sign-up button and a log-in link.
function Ready({ icon, title, bullets, ctaLabel, signUpHref }: {
  icon: LucideIcon;
  title: string;
  bullets: string[];
  ctaLabel: string;
  signUpHref: string;
}) {
  return (
    <SlideColumn>
      <div className="relative mb-[18px] flex size-[180px] shrink-0 items-center justify-center">
        <div aria-hidden className="absolute inset-0 rounded-full bg-white/18 motion-safe:animate-[tp-glow_2.8s_ease-in-out_infinite]" />
        <Pulsing scaleTo={1.1} duration={1100}>
          <IconHalo icon={icon} />
        </Pulsing>
      </div>

      <Heading>{title}</Heading>
      <ul className="mb-[18px] flex flex-col gap-2.5">
        {bullets.map((bullet) => (
          <li key={bullet}>
            <Subtext className="leading-6 text-white/88">•&nbsp; {bullet}</Subtext>
          </li>
        ))}
      </ul>

      <div className="mt-[18px] w-full">
        <Link
          href={signUpHref}
          className="mb-3 flex h-[52px] w-full items-center justify-center rounded-full bg-white text-base font-semibold whitespace-pre text-brand-dark outline-none transition hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-white/50"
        >
          {ctaLabel}
        </Link>
        <Link
          href="/sign-in"
          className="mt-1.5 block rounded-lg py-3 text-center text-[13px] text-white/80 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white"
        >
          Already have an account? <span className="font-extrabold text-white">Log In</span>
        </Link>
      </div>

      <p className="mt-2 px-3 text-center text-[11px] text-white/65">
        You can revisit this guide anytime from Profile → Help → Getting Started.
      </p>
    </SlideColumn>
  );
}

// Picks the body for one slide.
export function Slide({ id, signUpHref }: { id: SlideId; signUpHref: string }) {
  switch (id) {
    case "welcome":
      return (
        <Welcome
          icon={MapPinned}
          title="Welcome to TouchPoint!"
          tagline="ALL your business ALL in one place"
          body="A smarter way to support and engage with local businesses and enjoy a more rewarding experience with every TouchPoint"
        />
      );

    case "subscribe":
      return (
        <SlideColumn>
          <SlideIcon icon={BellRing} />
          <Heading>Follow the businesses that you value most</Heading>
          <Subtext>
            Be the first to know about their news, promotions, offers, events, and rewards and engage with them without
            the congestion of social media
          </Subtext>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { emoji: "☕", name: "Brew & Co" },
              { emoji: "💇", name: "StyleHub" },
              { emoji: "🍕", name: "Slice Palace" },
            ].map((b, i) => (
              <FadeIn key={b.name} delay={300 + i * 220}>
                <span className="flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-2 text-[13px] font-semibold">
                  <span aria-hidden className="text-sm">{b.emoji}</span>
                  {b.name}
                </span>
              </FadeIn>
            ))}
          </div>
          <div className="mt-3.5 flex flex-wrap justify-center gap-2">
            {["First to know", "Personalised offers", "All in one feed"].map((benefit, i) => (
              <FadeIn key={benefit} delay={900 + i * 180}>
                <span className="block rounded-full bg-white/18 px-3.5 py-[7px] text-xs font-semibold">{benefit}</span>
              </FadeIn>
            ))}
          </div>
        </SlideColumn>
      );

    case "refer":
      return (
        <SlideColumn>
          <SlideIcon icon={Users} />
          <Heading>Build a trusted friends business network</Heading>
          <Subtext>
            Refer and Share your experiences and build a portfolio of rewards points and recognition – it feels good to
            share a great business experience.
          </Subtext>
          <ul className="mt-1.5 flex w-full flex-col gap-2">
            {[
              { emoji: "🥈", name: "Silver Connector", color: "#9CA3AF", tag: "Refer 1–4 friends" },
              { emoji: "🥇", name: "Amber Insider", color: "var(--primary)", tag: "Refer 5–14 friends" },
              { emoji: "👑", name: "Purple VIP", color: "var(--primary)", tag: "15+ friends, top perks" },
            ].map((tier, i) => (
              <li key={tier.name}>
                <FadeIn delay={250 + i * 180}>
                  <div
                    className="flex items-center gap-3 rounded-xl border-[0.5px] border-l-4 border-white/18 bg-white/12 px-3.5 py-2.5"
                    style={{ borderLeftColor: tier.color }}
                  >
                    <span aria-hidden className="text-[22px]">{tier.emoji}</span>
                    <div className="flex-1">
                      <p className="text-[13px] font-bold">{tier.name}</p>
                      <p className="mt-px text-xs text-white/75">{tier.tag}</p>
                    </div>
                  </div>
                </FadeIn>
              </li>
            ))}
          </ul>
          <p className="mt-3.5 px-2 text-center text-[11px] text-white/70 italic">
            Points are non-monetary — they unlock badges, perks, and exclusive access. No cash value.
          </p>
        </SlideColumn>
      );

    case "earn":
      return (
        <SlideColumn>
          <SlideIcon icon={CircleStar} scaleTo={1.08} />
          <Heading>Every TouchPoint is an opportunity</Heading>
          <Subtext className="mb-[18px] leading-[26px] text-white/92">
            Choose to engage through simple goodwill gratitude or take advantage of a range of points and prizes
          </Subtext>
          <ActionList
            actions={[
              { emoji: "🏬", label: "Subscribe to a business", points: "+50" },
              { emoji: "👥", label: "Refer a friend", points: "+100" },
              { emoji: "🎟️", label: "Redeem an offer", points: "+25" },
              { emoji: "📅", label: "Attend a business event", points: "+75" },
              { emoji: "↗️", label: "Share a business post", points: "+10" },
            ]}
          />
        </SlideColumn>
      );

    case "redeem":
      return (
        <SlideColumn>
          <SlideIcon icon={Gift} />
          <Heading>Convert your points into REAL benefits & rewards</Heading>
          <Subtext>
            Use your points to unlock personalised deals, Prizes, VIP access and priority attention driven by loyalty
          </Subtext>
          <PerksAndGrid
            perks={["10% Off", "Free Coffee", "VIP Access"]}
            grid={[
              { emoji: "🏷️", label: "Discounts", sub: "In-store deals just for you" },
              { emoji: "🎁", label: "Free Items", sub: "Surprise drops & freebies" },
              { emoji: "⏱️", label: "Early Access", sub: "Beat the crowd to launches" },
              { emoji: "👑", label: "VIP Perks", sub: "Exclusive events & status" },
            ]}
          />
        </SlideColumn>
      );

    case "ready":
      return (
        <Ready
          icon={Rocket}
          title="You're Ready to go"
          bullets={["Invite friends to join your business network", "Explore businesses important to you"]}
          ctaLabel="🔍  Explore Businesses Near Me"
          signUpHref={signUpHref}
        />
      );

    case "biz-welcome":
      return (
        <Welcome
          icon={Store}
          title="Welcome, Business Owner!"
          tagline="Grow your business with TouchPoint"
          body="Get discovered by new customers, run offers and events, and build a loyalty program that keeps people coming back."
        />
      );

    case "biz-discover-offers":
      return (
        <SlideColumn>
          <SlideIcon icon={Megaphone} />
          <Heading>Get discovered & run offers</Heading>
          <Subtext>
            Show up where local customers are already looking, and give them a reason to walk through your door.
          </Subtext>
          <ActionList
            actions={[
              { emoji: "📍", label: "Get listed in the Business Directory" },
              { emoji: "🏷️", label: "Post exclusive offers & discounts" },
              { emoji: "📅", label: "Create events customers can join" },
              { emoji: "📣", label: "Reach subscribers with updates" },
            ]}
          />
        </SlideColumn>
      );

    case "biz-grow-loyalty":
      return (
        <SlideColumn>
          <SlideIcon icon={ChartLine} />
          <Heading>Build loyalty, grow customers</Heading>
          <Subtext>Set up a rewards program and turn first-time visitors into regulars.</Subtext>
          <PerksAndGrid
            perks={["Points", "Tiers", "Rewards"]}
            grid={[
              { emoji: "🎯", label: "Loyalty Program", sub: "Reward repeat customers" },
              { emoji: "🤝", label: "Invite Customers", sub: "Turn visitors into subscribers" },
              { emoji: "📈", label: "Grow Your Base", sub: "Stay top of mind, every visit" },
              { emoji: "⭐", label: "Build Trust", sub: "Reviews & ratings from real fans" },
            ]}
          />
        </SlideColumn>
      );

    case "biz-ready":
      return (
        <Ready
          icon={Store}
          title="Ready to get listed?"
          bullets={["Set up takes just a couple of minutes", "Finish your profile anytime from your dashboard"]}
          ctaLabel="🏪  Set Up My Business"
          signUpHref={signUpHref}
        />
      );
  }
}
