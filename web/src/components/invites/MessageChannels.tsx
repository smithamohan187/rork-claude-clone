"use client";

import { MessageCircle, Smartphone } from "lucide-react";
import { useIsPhone } from "@/hooks/useIsPhone";
import { smsLink, whatsappLink } from "@/lib/messageLinks";

const BTN =
  "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-primary/40";

// "Send by WhatsApp" and "Send as a text message" for a ready-made message, optionally to one phone number.
// WhatsApp works on every device (WhatsApp Web or the desktop app on a computer). A text message (SMS) only works from a
// phone, so on a computer that button is replaced by a short tip. Nothing is sent until the person presses Send.
export function MessageChannels({ message, phone, compact = false, who }: { message: string; phone?: string; compact?: boolean; who?: string }) {
  const isPhone = useIsPhone();
  const to = who ? ` to ${who}` : "";
  return (
    <div className={compact ? "flex flex-wrap items-center gap-2" : "flex flex-col gap-2"}>
      <div className="flex flex-wrap gap-2">
        <a
          href={whatsappLink(message, phone)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Send${to} by WhatsApp`}
          className={`${BTN} bg-[#25D366] text-[#05301A] hover:bg-[#25D366]/90`}
        >
          <MessageCircle size={16} aria-hidden />
          WhatsApp
        </a>
        {isPhone ? (
          <a href={smsLink(message, phone)} aria-label={`Send${to} as a text message`} className={`${BTN} bg-brand-dark text-white hover:bg-brand-dark/90`}>
            <Smartphone size={16} aria-hidden />
            Text message
          </a>
        ) : null}
      </div>
      {!isPhone && !compact ? (
        <p className="text-[12px] text-muted-foreground">Text messages (SMS) can only be sent from a phone. Open this page on your phone, or copy the message and paste it into any app.</p>
      ) : null}
    </div>
  );
}
