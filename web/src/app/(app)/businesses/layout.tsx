import { RequireAuth } from "@/components/RequireAuth";
import { SiteHeader } from "@/components/SiteHeader";

// Frame for the directory: signed-in visitors only (as in the app), with the small site header.
// The full signed-in navigation comes later with the app shell.
export default function BusinessesLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <SiteHeader />
      {children}
    </RequireAuth>
  );
}
