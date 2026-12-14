"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, LoaderCircle, Search, TriangleAlert, X } from "lucide-react";
import { useBusinessDirectory } from "@/hooks/useBusinessDirectory";
import { BusinessCard } from "./BusinessCard";
import { CategoryIcon } from "./CategoryIcon";
import { DirectorySkeleton } from "./DirectorySkeleton";
import { InviteBusinessBanner } from "./InviteBusinessBanner";

// Builds the address for a search + category pair, e.g. /businesses?q=cafe&category=Food%20%26%20Dining
function directoryUrl(search: string, category: string): string {
  const params = new URLSearchParams();
  if (search.trim()) params.set("q", search.trim());
  if (category) params.set("category", category);
  const qs = params.toString();
  return qs ? `/businesses?${qs}` : "/businesses";
}

// Shared look of a category button (a link, so it can be opened in a new tab and crawled).
function chipClass(active: boolean): string {
  return [
    "flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-[14px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-primary lg:w-full lg:rounded-xl lg:px-3",
    active
      ? "border-brand-dark bg-brand-dark text-white"
      : "border-chip-border bg-white text-brand-dark hover:bg-light-green",
  ].join(" ");
}

// The interactive part of /businesses: search box, category filter, result grid and "load more".
export function DirectoryView({ search, category }: { search: string; category: string }) {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const directory = useBusinessDirectory({ search, category });

  // The text in the box. It follows the address when that changes (back button, "reset").
  const [text, setText] = useState(search);
  const [lastSearch, setLastSearch] = useState(search);
  if (search !== lastSearch) {
    setLastSearch(search);
    setText(search);
  }

  // Wait 400ms after the last keystroke before changing the address (same delay as the app).
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Typing replaces the address instead of adding a history entry for every pause.
  function handleTyping(value: string) {
    setText(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      startTransition(() => router.replace(directoryUrl(value, category), { scroll: false }));
    }, 400);
  }

  // Pressing Enter searches straight away and keeps a history entry.
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (timer.current) clearTimeout(timer.current);
    startTransition(() => router.push(directoryUrl(text, category), { scroll: false }));
  }

  // Empties the search box and the category.
  function handleReset() {
    if (timer.current) clearTimeout(timer.current);
    setText("");
    startTransition(() => router.push("/businesses", { scroll: false }));
  }

  const { businesses, total, categories, isLoading, errorMessage } = directory;
  const filtered = search !== "" || category !== "";
  const busy = isNavigating || directory.isRefreshing;

  return (
    <>
      {/* Green header band with the search box, like the top of the app screen. */}
      <section className="rounded-b-[24px] bg-brand-dark text-white">
        <div className="mx-auto w-full max-w-[1200px] px-4 pt-8 pb-8 md:px-6 md:pt-12 md:pb-10">
          <div className="flex items-center gap-3">
            <Building2 aria-hidden className="size-7 shrink-0 md:size-8" />
            <h1 className="text-[26px] font-bold md:text-[30px]">Business Directory</h1>
          </div>
          <p className="mt-2 max-w-[560px] text-[15px] text-white/80">
            Find local businesses, see what people think of them and subscribe for offers, events and rewards.
          </p>
          <form role="search" onSubmit={handleSubmit} className="mt-6 max-w-[640px]">
            <label htmlFor="directory-search" className="sr-only">
              Search businesses by name
            </label>
            <div className="flex h-12 items-center gap-2.5 rounded-[14px] bg-white/15 px-4 focus-within:bg-white/25 focus-within:ring-2 focus-within:ring-white/70">
              <Search aria-hidden size={18} className="shrink-0 text-white/80" />
              <input
                id="directory-search"
                type="search"
                value={text}
                maxLength={100}
                onChange={(e) => handleTyping(e.target.value)}
                placeholder="Search businesses..."
                autoComplete="off"
                className="h-full min-w-0 flex-1 appearance-none bg-transparent text-[15px] text-white outline-none placeholder:text-white/70 [&::-webkit-search-cancel-button]:hidden"
              />
              {text ? (
                <button
                  type="button"
                  onClick={() => handleTyping("")}
                  aria-label="Clear search"
                  className="-mr-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/80 outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X aria-hidden size={16} />
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </section>

      <InviteBusinessBanner />

      <main className="mx-auto grid w-full max-w-[1200px] flex-1 grid-cols-1 gap-6 px-4 py-6 md:px-6 md:py-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        {/* Category filter: a scrolling row of chips on phones, a wrapped row on tablets, a side list on desktop. */}
        <aside aria-label="Filter by category" className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-3 hidden text-[13px] font-semibold tracking-wide text-muted-foreground uppercase lg:block">
            Categories
          </h2>
          <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 lg:flex-col lg:gap-1.5">
            <Link
              href={directoryUrl(search, "")}
              scroll={false}
              aria-current={category === "" ? "true" : undefined}
              className={chipClass(category === "")}
            >
              All
            </Link>
            {categories.map((cat) => {
              const active = category === cat.name;
              return (
                <Link
                  key={cat.id}
                  // Choosing the active category again clears it, like in the app.
                  href={directoryUrl(search, active ? "" : cat.name)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={chipClass(active)}
                >
                  <CategoryIcon name={cat.icon} size={15} />
                  <span className="whitespace-nowrap lg:whitespace-normal">{cat.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <section aria-label="Results" aria-busy={busy} className="min-w-0">
          {errorMessage && businesses.length === 0 ? (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-[20px] bg-error-tint px-6 py-12 text-center">
              <TriangleAlert aria-hidden className="size-9 text-destructive" />
              <p className="text-[17px] font-bold text-foreground">We could not load the businesses</p>
              <p className="max-w-[420px] text-[14px] text-muted-foreground">{errorMessage}</p>
              <button
                type="button"
                onClick={directory.retry}
                className="mt-2 flex h-11 cursor-pointer items-center rounded-full bg-brand-dark px-6 text-[15px] font-semibold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
              >
                Try again
              </button>
            </div>
          ) : isLoading ? (
            <DirectorySkeleton />
          ) : businesses.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
              <div className="mb-3 flex size-20 items-center justify-center rounded-full bg-light-green text-brand-dark">
                <Search aria-hidden size={34} />
              </div>
              <p className="text-[18px] font-bold text-foreground">No businesses found</p>
              <p className="max-w-[360px] text-[14px] text-muted-foreground">
                Try a different search term or category.
              </p>
              {filtered ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 flex h-11 cursor-pointer items-center rounded-full bg-brand-dark px-6 text-[15px] font-semibold text-white outline-none hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40"
                >
                  Reset filters
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-2">
                <p aria-live="polite" className="text-[14px] text-muted-foreground">
                  {total === 1 ? "1 business" : `${total} businesses`}
                  {category ? ` in ${category}` : ""}
                  {search ? ` matching “${search}”` : ""}
                </p>
                {filtered ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex min-h-11 cursor-pointer items-center rounded-full px-3 text-[14px] font-semibold text-brand-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Reset filters
                  </button>
                ) : null}
              </div>

              <ul
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 md:gap-5 ${busy ? "opacity-60 transition-opacity" : ""}`}
              >
                {businesses.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <BusinessCard item={item} />
                  </li>
                ))}
              </ul>

              {errorMessage ? (
                <p role="alert" className="mt-5 rounded-xl bg-error-tint px-4 py-3 text-center text-[14px] text-destructive">
                  {errorMessage}
                </p>
              ) : null}

              {directory.hasMore ? (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={directory.loadMore}
                    disabled={directory.isLoadingMore}
                    className="flex h-12 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-full bg-brand-dark px-8 text-base font-semibold text-white outline-none transition hover:bg-brand-dark/90 focus-visible:ring-4 focus-visible:ring-primary/40 disabled:cursor-default disabled:opacity-70"
                  >
                    {directory.isLoadingMore ? (
                      <>
                        <LoaderCircle aria-hidden className="size-5 animate-spin" />
                        Loading…
                      </>
                    ) : (
                      "Show more businesses"
                    )}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>
      </main>
    </>
  );
}
