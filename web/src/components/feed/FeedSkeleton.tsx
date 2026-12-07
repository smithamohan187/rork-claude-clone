// Grey placeholder shaped like a post, shown while the feed loads.
export function FeedSkeleton() {
  return (
    <ul role="status" aria-label="Loading your feed" className="flex animate-pulse flex-col">
      {[0, 1].map((i) => (
        <li key={i} className="border-b border-hairline pb-4">
          <div className="flex items-center gap-3 px-3 py-3 md:px-1">
            <span className="size-10 rounded-full bg-input-fill" />
            <span className="h-3 w-32 rounded bg-input-fill" />
          </div>
          <div className="aspect-[4/5] w-full bg-input-fill md:aspect-square" />
          <div className="flex flex-col gap-2 px-3 pt-4 md:px-1">
            <span className="h-3 w-20 rounded bg-input-fill" />
            <span className="h-3 w-3/4 rounded bg-input-fill" />
            <span className="h-3 w-1/2 rounded bg-input-fill" />
          </div>
        </li>
      ))}
    </ul>
  );
}
