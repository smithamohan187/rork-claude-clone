import { AuthAwareHeader } from "@/components/public/AuthAwareHeader";
import { SiteFooter } from "@/components/public/SiteFooter";

// Frame for public pages (legal and help): open to everyone, no sign-in needed.
// Signed-out visitors see the public header, signed-in visitors see the normal app header.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-input-fill">
      <AuthAwareHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
