// Grey placeholder cards shown while the directory loads.
export function DirectorySkeleton() {
  return (
    <div role="status" aria-label="Loading businesses">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-5 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="overflow-hidden rounded-[20px] bg-white ring-1 ring-hairline">
            <div className="aspect-[16/10] animate-pulse bg-input-fill" />
            <div className="flex flex-col gap-2.5 p-4">
              <div className="h-5 w-2/3 animate-pulse rounded bg-input-fill" />
              <div className="h-5 w-1/3 animate-pulse rounded bg-input-fill" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-input-fill" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
