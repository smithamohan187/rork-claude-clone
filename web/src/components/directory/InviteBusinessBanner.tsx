"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import Link from "next/link";
import { Mail, Store, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { fetchBusinessInviteCode } from "@/lib/api/services/businessInvite.service";
import { CopyCodeButton } from "@/components/coupons/CopyCodeButton";
import { SectionError, SectionLoading } from "@/components/business-profile/parts";
import { toPlainMessage } from "@/lib/errors";
import { INVITE_BODY, INVITE_SUBJECT, inviteMessage } from "@/lib/businessInviteMessage";

const schema = z.object({
  email: z.string().trim().min(1, "Enter the business's email address").pipe(z.email("Enter a valid email address")),
});

// "Know a Business? Invite Them!" (web version of components/feed/BusinessInviteBanner.tsx). The app also
// offers SMS and WhatsApp; the website offers a link to copy and an email that opens in the visitor's own
// email app (the backend does not send invitation emails).
export function InviteBusinessBanner() {
  const { user } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  // Only asked for once the box is opened, so browsing the directory does not create a code.
  const invite = useQuery({
    queryKey: ["business-invite-code", user?.profile_id ?? "member"],
    queryFn: fetchBusinessInviteCode,
    enabled: Boolean(user) && open,
    retry: false,
  });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const emailError = form.formState.errors.email?.message;

  // Opens the visitor's email app with the invitation filled in.
  const sendEmail = form.handleSubmit(({ email }) => {
    if (!invite.data) return;
    window.location.assign(
      `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(INVITE_SUBJECT)}&body=${encodeURIComponent(inviteMessage(INVITE_BODY, invite.data.url))}`,
    );
  });

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-6 md:px-6 md:pt-8">
      <div className="flex flex-col gap-4 rounded-[20px] bg-gradient-to-br from-primary to-brand-dark p-5 text-white sm:flex-row sm:items-center">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/20" aria-hidden>
          <Store size={26} />
        </span>
        <div className="flex-1">
          <h2 className="text-[18px] font-bold">Know a Business? Invite Them!</h2>
          <p className="text-[13px] text-white/90">
            Help your community grow. When a business joins with your link, you become one of its members.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            dialog.current?.showModal();
          }}
          className="min-h-11 cursor-pointer rounded-full bg-white px-6 text-[14px] font-bold text-brand-dark outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-white/60"
        >
          Invite a Business
        </button>
      </div>

      <dialog
        ref={dialog}
        // A click on the dark area around the box closes it.
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        aria-labelledby="invite-business-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white shadow-[0_6px_18px_rgba(0,0,0,0.16)] backdrop:bg-black/45"
      >
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="invite-business-title" className="text-[18px] font-bold text-foreground">Invite a Business</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="flex size-10 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-input-fill focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              <X size={18} aria-hidden />
            </button>
          </div>

          {invite.data ? (
            <>
              <div className="flex flex-col gap-2">
                <p className="text-[12px] font-semibold text-muted-foreground">Your invite link</p>
                <p className="rounded-xl bg-input-fill px-3.5 py-2.5 text-[14px] break-all select-all">{invite.data.url}</p>
                <CopyCodeButton code={invite.data.url} label="Copy link" />
              </div>
              <form onSubmit={sendEmail} noValidate className="flex flex-col gap-2 border-t border-hairline pt-4">
                <label htmlFor="invite-business-email" className="text-[12px] font-semibold text-muted-foreground">
                  Or email the business
                </label>
                <input
                  id="invite-business-email"
                  type="email"
                  autoComplete="off"
                  placeholder="owner@business.com"
                  aria-invalid={emailError ? true : undefined}
                  className="h-11 w-full rounded-xl bg-input-fill px-3.5 text-[15px] outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
                  {...form.register("email")}
                />
                {emailError ? <p role="alert" className="text-[13px] text-destructive">{emailError}</p> : null}
                <button
                  type="submit"
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-6 text-[14px] font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  <Mail size={16} aria-hidden />
                  Open in my email app
                </button>
                <Link href="/business-invite/email" onClick={() => dialog.current?.close()} className="mt-1 text-center text-[13px] font-semibold text-brand-dark underline-offset-2 outline-none hover:underline focus-visible:ring-4 focus-visible:ring-primary/40">
                  Invite several businesses by email
                </Link>
              </form>
            </>
          ) : invite.isError ? (
            <SectionError message={toPlainMessage(invite.error, "Could not load your invite link.")} onRetry={() => invite.refetch()} />
          ) : (
            <SectionLoading label="Loading your invite link" />
          )}
        </div>
      </dialog>
    </div>
  );
}
