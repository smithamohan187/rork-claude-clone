// Links that open WhatsApp or the phone's text-message app with a message ready. Nothing is sent until the person
// presses Send there (a browser cannot send a text or a WhatsApp message by itself).

// "+91 98765-43210" -> "+919876543210" (spaces, dashes and brackets removed, a leading + kept)
export function cleanPhone(raw: string): string {
  const t = raw.trim();
  return (t.startsWith("+") ? "+" : "") + t.replace(/\D/g, "");
}

// WhatsApp needs the full international number (country code, digits only). A number typed without a country code
// cannot be used (WhatsApp would say it is invalid), so then the link just opens WhatsApp and lets the person choose.
export function whatsappLink(message: string, phone?: string): string {
  const p = phone ? cleanPhone(phone) : "";
  const international = p.startsWith("+") ? p.slice(1) : p.startsWith("00") ? p.slice(2) : "";
  return `https://wa.me/${international.length >= 8 ? international : ""}?text=${encodeURIComponent(message)}`;
}

// "sms:" with "?&body=" works on both iPhone and Android.
export function smsLink(message: string, phone?: string): string {
  const p = phone ? cleanPhone(phone) : "";
  return `sms:${p}?&body=${encodeURIComponent(message)}`;
}
