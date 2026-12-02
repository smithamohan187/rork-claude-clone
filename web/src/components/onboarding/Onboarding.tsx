"use client";

import Link from "next/link";
import { ChevronLeft, Store, User, type LucideIcon } from "lucide-react";
import { useOnboarding, type Role } from "@/hooks/useOnboarding";
import { IconHalo } from "./parts";
import { Slide } from "./slides";

const ROLE_CARDS: { role: Role; icon: LucideIcon; title: string; body: string }[] = [
  { role: "customer", icon: User, title: "I'm a Customer", body: "Discover businesses, earn points, redeem rewards." },
  { role: "business", icon: Store, title: "I'm a Business Owner", body: "List your business, run offers, build loyalty." },
];

// The white dot + app name in the top-left corner.
function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-[17px] font-extrabold tracking-[-0.4px]">
      <span aria-hidden className="size-2.5 rounded-full bg-white" />
      TouchPoint
    </span>
  );
}

// First view: choose between the customer and business owner paths.
function RoleSelect({ onSelectRole }: { onSelectRole: (role: Role) => void }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col items-center px-7 pt-12 pb-8 sm:justify-center sm:pt-4 sm:pb-16">
        <h1 className="mb-3.5 text-center text-2xl leading-[30px] font-bold tracking-[-0.4px] text-balance [text-shadow:0_1px_6px_rgb(0_0_0/0.7)]">
          How will you use TouchPoint?
        </h1>
        <p className="mb-[18px] px-7 text-center text-[15px] leading-6 text-white/92 [text-shadow:0_1px_4px_rgb(0_0_0/0.5)]">
          Pick the path that fits you best — you can always add a business later.
        </p>

        <div className="mt-3 grid w-full gap-4 sm:grid-cols-2">
          {ROLE_CARDS.map((card) => (
            <button
              key={card.role}
              type="button"
              onClick={() => onSelectRole(card.role)}
              className="flex w-full cursor-pointer flex-col items-center rounded-[20px] border-[0.5px] border-white/18 bg-white/12 px-5 py-6 text-center outline-none transition hover:bg-white/20 focus-visible:ring-4 focus-visible:ring-white/50 active:bg-white/25"
            >
              <IconHalo icon={card.icon} size={44} />
              <span className="mb-1.5 text-lg font-bold">{card.title}</span>
              <span className="text-[13px] leading-[18px] text-white/85">{card.body}</span>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

// The home page: role picker first, then the swipeable intro slides for that role.
export function Onboarding() {
  const {
    isAuthenticated,
    role,
    slides,
    activeIndex,
    isLastSlide,
    signUpHref,
    trackRef,
    handleScroll,
    handleNext,
    handleBack,
    selectRole,
  } = useOnboarding();

  // Signed in: the redirect is on its way, so don't show the picker.
  if (isAuthenticated) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-[15px] text-white">
        Taking you to your account…
      </main>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col text-white">
      <header className="mx-auto flex min-h-[50px] w-full max-w-5xl shrink-0 items-center justify-between px-[22px] pt-2 pb-1">
        <div className="flex items-center gap-2.5">
          {role !== null && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Back"
              className="flex size-[34px] cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/28 outline-none transition hover:bg-black/45 focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronLeft aria-hidden size={22} />
            </button>
          )}
          <Wordmark />
        </div>
        {role !== null && !isLastSlide && (
          <Link
            href={signUpHref}
            className="rounded-md p-1.5 text-sm font-semibold text-white/85 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white"
          >
            Skip
          </Link>
        )}
      </header>

      {role === null ? (
        <RoleSelect onSelectRole={selectRole} />
      ) : (
        <>
          <main
            key={role}
            ref={trackRef}
            onScroll={handleScroll}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none]"
          >
            {slides.map((id, i) => (
              <section
                key={id}
                aria-label={`Step ${i + 1} of ${slides.length}`}
                // Off-screen slides can't be clicked or tabbed into.
                inert={i !== activeIndex}
                className="relative w-full shrink-0 snap-center snap-always overflow-x-hidden overflow-y-auto"
              >
                <Slide id={id} signUpHref={signUpHref} />
              </section>
            ))}
          </main>

          <footer className="mx-auto w-full max-w-md shrink-0 px-[22px] pt-3 pb-10 [@media(max-height:700px)]:pb-4">
            <div aria-hidden className="mb-4 flex items-center justify-center gap-1.5">
              {slides.map((id, i) => (
                <span
                  key={id}
                  className={`h-1 rounded-full bg-white transition-all duration-300 ${i === activeIndex ? "w-[26px]" : "w-2 opacity-40"}`}
                />
              ))}
            </div>
            {!isLastSlide && (
              <button
                type="button"
                onClick={handleNext}
                className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-full bg-white text-base font-semibold tracking-[0.2px] whitespace-pre text-brand-dark outline-none transition hover:bg-white/90 focus-visible:ring-4 focus-visible:ring-white/50"
              >
                {activeIndex === 0 ? "Let's Go" : "Next"}  →
              </button>
            )}
          </footer>
        </>
      )}
    </div>
  );
}
