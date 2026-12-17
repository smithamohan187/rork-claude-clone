"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Mail, Printer, Share2 } from "lucide-react";
import { useBusinessQr } from "@/hooks/useBusinessQr";
import { Avatar } from "@/components/detail/Avatar";
import { CopyCodeButton } from "@/components/coupons/CopyCodeButton";
import { QrCode } from "@/components/coupons/couponParts";
import { EmptyBox, SectionError, SectionLoading } from "@/components/business-profile/parts";
import { downloadQrPng } from "@/lib/qrImage";

const ACTION =
  "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40";

// "My QR Code" (web version of app/business-qr/[id].tsx): the code customers scan to subscribe, to show
// at the counter or print. Only the owner of the business can see it; everyone else goes to its profile.
// The app's centre logo, screen brightness and keep-awake are phone things and are left out.
export function BusinessQrView({ idParam }: { idParam: string }) {
  const router = useRouter();
  const qr = useBusinessQr(idParam);
  const [canShare, setCanShare] = useState(false);

  // Does this browser have the share sheet (phones, some desktops)? If not, "Share" opens an email instead.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a browser feature once after loading
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  // While this page is open, printing shows only the QR card (the top bar and footer are hidden by globals.css).
  useEffect(() => {
    document.body.classList.add("printing-qr");
    return () => document.body.classList.remove("printing-qr");
  }, []);

  // Not the owner: back to the public profile, like the app.
  useEffect(() => {
    if (qr.business && !qr.isOwner && qr.id) router.replace(`/business-profile/${qr.id}`);
  }, [qr.business, qr.isOwner, qr.id, router]);

  const name = qr.business?.name ?? "";
  const shareText = qr.url ? `Subscribe to ${name || "us"} on TouchPoint and start earning rewards: ${qr.url}` : "";

  async function share() {
    if (!qr.url) return;
    if (canShare) {
      try {
        await navigator.share({ title: name, text: `Subscribe to ${name || "us"} on TouchPoint and start earning rewards`, url: qr.url });
      } catch {
        // The visitor closed the share sheet: nothing to do.
      }
    } else {
      window.location.assign(`mailto:?subject=${encodeURIComponent(`Subscribe to ${name || "us"} on TouchPoint`)}&body=${encodeURIComponent(shareText)}`);
    }
  }

  let body;
  if (qr.noBusiness) {
    body = (
      <EmptyBox
        title="You don't have a business yet"
        hint="Create a business profile to get your QR code."
      />
    );
  } else if (qr.errorMessage) body = <SectionError message={qr.errorMessage} onRetry={qr.retry} />;
  else if (qr.notFound) body = <EmptyBox title="Business not found" hint="This business may have been removed." />;
  else if (qr.isLoading || !qr.business || !qr.isOwner || !qr.url) body = <SectionLoading label="Loading your QR code" />;
  else {
    const url = qr.url;
    const business = qr.business;
    body = (
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-10">
        {/* The card to show or print */}
        <div
          id="qr-print-card"
          className="mx-auto w-full max-w-[420px] overflow-hidden rounded-[24px] bg-white shadow-[0_6px_18px_rgba(0,0,0,0.16)] ring-1 ring-hairline print:max-w-none print:shadow-none"
        >
          <div className="flex items-center justify-between bg-brand-dark px-5 py-3 text-white">
            <span className="text-[13px] font-bold tracking-[1px] uppercase">Scan to subscribe</span>
            <span className="text-[13px] font-semibold text-white/80">TouchPoint</span>
          </div>
          <div className="flex flex-col items-center gap-4 px-6 py-7">
            <div className="flex flex-col items-center gap-2 text-center">
              <Avatar name={business.name} url={business.logo_url} size={56} />
              <p className="text-[20px] leading-6 font-bold">{business.name}</p>
              {business.category_name ? <p className="text-[13px] text-muted-foreground">{business.category_name}</p> : null}
            </div>
            <div className="aspect-square w-full max-w-[300px] rounded-2xl bg-white p-2 ring-1 ring-hairline">
              <QrCode value={url} label={`QR code to subscribe to ${business.name}`} />
            </div>
            <p className="text-center text-[13px] text-muted-foreground">Point your phone camera at the code</p>
          </div>
        </div>

        {/* Link, actions and tips */}
        <div className="no-print flex min-w-0 flex-col gap-5">
          <div>
            <p className="text-[12px] font-bold tracking-[1.5px] text-primary">SHOW THIS AT YOUR COUNTER</p>
            <p className="mt-1 text-[16px] text-foreground">
              {qr.welcomePoints > 0
                ? `Customers scan to subscribe and start earning ${qr.welcomePoints} welcome point${qr.welcomePoints === 1 ? "" : "s"}.`
                : `Customers scan to subscribe to ${business.name}.`}
            </p>
          </div>

          <section aria-labelledby="qr-link-heading" className="rounded-[20px] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-hairline">
            <h2 id="qr-link-heading" className="mb-2 text-[13px] font-semibold text-muted-foreground">Public link</h2>
            <p className="rounded-xl bg-input-fill px-3.5 py-2.5 text-[14px] break-all select-all">{url}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CopyCodeButton code={url} label="Copy link" />
              <button type="button" onClick={share} className={`${ACTION} bg-light-green text-brand-dark hover:bg-primary/20`}>
                {canShare ? <Share2 size={16} aria-hidden /> : <Mail size={16} aria-hidden />}
                {canShare ? "Share" : "Email link"}
              </button>
            </div>
          </section>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => downloadQrPng(url, `${business.name.replace(/[^\w-]+/g, "-")}-qr.png`)} className={`${ACTION} bg-brand-dark text-white hover:bg-brand-dark/90`}>
              <Download size={16} aria-hidden /> Download QR code
            </button>
            <button type="button" onClick={() => window.print()} className={`${ACTION} border border-brand-dark/40 bg-white text-brand-dark hover:bg-light-green`}>
              <Printer size={16} aria-hidden /> Print
            </button>
          </div>

          <section aria-labelledby="qr-tips-heading" className="rounded-[20px] bg-input-fill p-5">
            <h2 id="qr-tips-heading" className="mb-2 text-[15px] font-bold">Tips</h2>
            <ul className="flex flex-col gap-1.5 text-[14px] text-foreground">
              <li>• Print it and place it at the counter, on receipts, or in your shop window.</li>
              <li>• Works with any phone camera or Google Lens.</li>
              <li>• Use &ldquo;Download QR code&rdquo; to put it in your own flyer or poster.</li>
            </ul>
          </section>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
      <div className="no-print flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label="Back to your dashboard"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-input-fill text-foreground outline-none transition hover:bg-light-green focus-visible:ring-4 focus-visible:ring-primary/40"
        >
          <ArrowLeft size={20} aria-hidden />
        </Link>
        <h1 className="text-[26px] font-bold tracking-[-0.5px] md:text-[30px]">My QR Code</h1>
      </div>
      {body}
    </main>
  );
}
