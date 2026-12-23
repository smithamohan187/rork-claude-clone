"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Gift, Link2, Mail, Share2, UserCheck, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useInviteLink } from "@/hooks/useInviteLink";
import { inviteMessage, useInviteByEmail } from "@/hooks/useInviteByEmail";
import { SectionError } from "@/components/business-profile/parts";
import { CopyCodeButton } from "@/components/coupons/CopyCodeButton";
import { MessageChannels } from "@/components/invites/MessageChannels";

const CARD = "rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline md:p-6";

// Grey pulsing shapes while the invite link loads.
function CardsSkeleton() {
  return (
    <div role="status" aria-label="Loading your invite link" className="grid animate-pulse grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="h-[260px] rounded-[20px] bg-input-fill" />
      <div className="h-[260px] rounded-[20px] bg-input-fill" />
    </div>
  );
}

// "Invite Friends" (web version of app/invite-friends/contacts.tsx). The app reads the phone's contacts and opens SMS;
// a browser cannot, so the website offers the same invite link and code to copy, plus an email box that opens the
// visitor's own email app with the message ready (there is no backend endpoint that sends a friend an invitation).
// Business accounts are sent to their dashboard, like My Referrals.
export function InviteFriendsView() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const isBusiness = user?.profile_type === "business";
  const link = useInviteLink(Boolean(user) && !isBusiness);
  const mail = useInviteByEmail(link.referral?.url ?? null);
  const { register, formState } = mail.form;
  const emailError = formState.errors.email?.message;

  useEffect(() => {
    if (!authLoading && isBusiness) router.replace("/dashboard");
  }, [authLoading, isBusiness, router]);

  const waiting = authLoading || !user || isBusiness || link.isLoading;
  const referral = link.referral;

  let body;
  if (waiting) body = <CardsSkeleton />;
  else if (link.errorMessage || !referral) body = <SectionError message={link.errorMessage ?? "Could not load your invite link."} onRetry={link.retry} />;
  else {
    body = (
      <>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          {/* Share the link or the code */}
          <section className={CARD} aria-labelledby="invite-link-heading">
            <h2 id="invite-link-heading" className="mb-1 flex items-center gap-2 text-[18px] font-bold">
              <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-primary text-white">
                <Share2 size={18} />
              </span>
              Your referral link
            </h2>
            <p className="mb-4 text-[13px] text-muted-foreground">Send this link to a friend. It is the same every time.</p>

            <p id="invite-url-label" className="mb-1 text-[12px] font-semibold text-muted-foreground">Link</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p
                aria-labelledby="invite-url-label"
                className="flex min-h-11 min-w-0 items-center rounded-xl bg-input-fill px-3.5 py-2.5 text-[14px] leading-5 break-all select-all sm:flex-1"
              >
                {referral.url}
              </p>
              <CopyCodeButton code={referral.url} label="Copy link" className="sm:w-36 sm:shrink-0" />
            </div>

            <p className="mt-5 mb-1 text-[12px] font-semibold text-muted-foreground">Or give them your code to type when they sign up</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="flex min-h-11 min-w-0 items-center rounded-xl bg-light-green px-3.5 py-2.5 font-mono text-[18px] font-bold tracking-[2px] break-all text-brand-dark sm:flex-1" aria-label="Your referral code">
                {referral.code}
              </p>
              <CopyCodeButton code={referral.code} label="Copy code" className="sm:w-36" />
            </div>
          </section>

          {/* Send the link by WhatsApp or text: opens those apps with the message ready */}
          <section className={CARD} aria-labelledby="invite-chat-heading">
            <h2 id="invite-chat-heading" className="mb-1 flex items-center gap-2 text-[18px] font-bold">Send by WhatsApp or text</h2>
            <p className="mb-4 text-[13px] text-muted-foreground">The app opens with your invitation written. Choose your friend there and press Send.</p>
            <MessageChannels message={inviteMessage(referral.url)} />
          </section>

          {/* Invite by email: opens the visitor's own email app */}
          <section className={CARD} aria-labelledby="invite-email-heading">
            <h2 id="invite-email-heading" className="mb-1 flex items-center gap-2 text-[18px] font-bold">
              <span aria-hidden className="flex size-9 items-center justify-center rounded-full bg-brand-dark text-white">
                <Mail size={18} />
              </span>
              Invite by email
            </h2>
            <p className="mb-4 text-[13px] text-muted-foreground">
              Type your friend&apos;s email address. Your email app opens with the invitation ready to send.
            </p>
            <form method="post" onSubmit={mail.onSubmit} noValidate className="flex flex-col gap-3">
              <div>
                <label htmlFor="invite-email" className="mb-1 block text-[12px] font-semibold text-muted-foreground">Friend&apos;s email address</label>
                <input
                  id="invite-email"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="friend@example.com"
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? "invite-email-error" : undefined}
                  className="h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none placeholder:text-placeholder focus-visible:ring-4 focus-visible:ring-primary/40"
                  {...register("email", { onChange: () => { mail.form.clearErrors("email"); mail.clearOpened(); } })}
                />
                {emailError ? <p id="invite-email-error" role="alert" className="mt-1 text-[13px] text-destructive">{emailError}</p> : null}
              </div>
              <button
                type="submit"
                className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                <Mail size={16} aria-hidden />
                Open in my email app
              </button>
            </form>
            {mail.opened ? (
              <div role="status" className="mt-4 rounded-xl bg-light-green p-3.5 text-[13px] leading-[18px] text-brand-dark">
                <p>
                  Your email app should open with a message to <strong className="break-all">{mail.opened}</strong>. Nothing is sent
                  until you press Send there. If nothing opened, copy the message and paste it into an email yourself.
                </p>
                <CopyCodeButton code={inviteMessage(referral.url)} label="Copy message" className="mt-3 w-full sm:w-44" />
              </div>
            ) : null}
          </section>
        </div>

        {/* What happens next (only what the backend really does) */}
        <section className={CARD} aria-labelledby="invite-how-heading">
          <h2 id="invite-how-heading" className="mb-4 text-[18px] font-bold">How it works</h2>
          <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { icon: Link2, title: "Share your link or code", text: "Send the link to a friend, or tell them your code." },
              { icon: UserCheck, title: "They sign up", text: "When they create an account with your link or code, you are connected." },
              { icon: Users, title: "See them in My Referrals", text: "They appear in your list and you get a notification." },
            ].map((s, n) => (
              <li key={s.title} className="flex items-start gap-3">
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-green text-brand-dark">
                  <s.icon size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{n + 1}. {s.title}</span>
                  <span className="block text-[13px] text-muted-foreground">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/my-referrals"
          aria-label="Back to My Referrals"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <div className="min-w-[11rem] flex-1">
          <h1 className="text-[26px] font-bold tracking-[-0.5px] text-foreground md:text-[30px]">Invite Friends to TouchPoint</h1>
          <p className="text-[13px] text-muted-foreground">Share your link or code, or send an email invitation</p>
        </div>
        <Link
          href="/my-referrals"
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-5 text-[14px] font-semibold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <Gift size={16} aria-hidden />
          My Referrals
        </Link>
      </div>
      {body}
    </main>
  );
}
