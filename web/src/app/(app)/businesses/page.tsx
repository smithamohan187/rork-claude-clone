import type { Metadata } from "next";
import { Suspense } from "react";
import { DirectoryView } from "@/components/directory/DirectoryView";
import { DirectorySkeleton } from "@/components/directory/DirectorySkeleton";

export const metadata: Metadata = {
  title: "Business Directory",
  // Signed-in page: nothing here for search engines.
  robots: { index: false, follow: false },
};

// The page content only shows once the visitor is known to be signed in (checked in the browser),
// so there is nothing for the instant-navigation check to look at.
export const instant = false;

// Takes one value from the address, trims it and keeps it short (the backend allows 100 characters).
function readParam(value: string | string[] | undefined): string {
  const first = Array.isArray(value) ? value[0] : value;
  return (first ?? "").trim().slice(0, 100);
}

// Business directory (web version of app/(tabs)/marketplace/businessDirectory.tsx). Only signed-in
// visitors see it (the layout checks), and the businesses are loaded in the browser after that.
export default function BusinessesPage({ searchParams }: PageProps<"/businesses">) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <Suspense fallback={<DirectoryFallback />}>
        <DirectoryLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function DirectoryFallback() {
  return (
    <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 md:px-6">
      <DirectorySkeleton />
    </main>
  );
}

// Reads the address (?q=...&category=...) and hands it to the directory.
async function DirectoryLoader({ searchParams }: { searchParams: PageProps<"/businesses">["searchParams"] }) {
  const params = await searchParams;
  return <DirectoryView search={readParam(params.q)} category={readParam(params.category)} />;
}
