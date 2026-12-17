"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { fetchBusinessProfile } from "@/lib/api/services/businessProfile.service";
import { captureInviteFromUrl, type PendingInvite } from "@/lib/pendingInvite";

// Shown on the sign-up and sign-in pages when the visitor came from an invite or share link
// (?invite=CODE): tells them what signing in will do with it.
export function InviteNotice({ page }: { page: "sign-in" | "sign-up" | "business-sign-up" }) {
  const [invite, setInvite] = useState<PendingInvite | null>(null);

  useEffect(() => {
    let active = true;
    captureInviteFromUrl().then((found) => {
      if (active) setInvite(found);
    });
    return () => {
      active = false;
    };
  }, []);

  const business = useQuery({
    queryKey: ["invite-business", invite?.business_id],
    queryFn: () => fetchBusinessProfile(invite?.business_id as string),
    enabled: invite?.content_type === "business" || invite?.content_type === "business_qr",
    retry: false,
  });

  if (!invite) return null;
  const name = business.data?.name;
  // Someone invited to register a business.
  if (invite.content_type === "business_invite") {
    return (
      <p role="status" className="mb-5 flex items-start gap-3 rounded-xl bg-light-green p-3.5 text-[14px] leading-5 text-brand-dark">
        <Gift size={18} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          {page === "business-sign-up" ? (
            "A friend invited you to join TouchPoints as a business. Register your business and they'll become one of your members."
          ) : (
            <>
              This link invites you to register a business on TouchPoints.{" "}
              <Link href={`/business-sign-up?invite=${encodeURIComponent(invite.code)}`} className="font-semibold underline">
                Sign up as a business
              </Link>
            </>
          )}
        </span>
      </p>
    );
  }
  return (
    <p role="status" className="mb-5 flex items-start gap-3 rounded-xl bg-light-green p-3.5 text-[14px] leading-5 text-brand-dark">
      <Gift size={18} className="mt-0.5 shrink-0" aria-hidden />
      <span>
        {invite.content_type === "business" || invite.content_type === "business_qr"
          ? `${invite.content_type === "business_qr" ? "Subscribe to" : "You've been invited to join"} ${name ?? "a business"} on TouchPoints. Sign up or sign in and you'll be subscribed automatically.`
          : invite.content_type === "app_referral"
            ? "A friend invited you to TouchPoints. Create your account to connect with them."
            : "Sign up or sign in to open the link you were sent."}
      </span>
    </p>
  );
}
