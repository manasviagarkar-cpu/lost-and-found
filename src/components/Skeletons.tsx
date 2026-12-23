export function LatestStripSkeleton() {
  return (
    <div className="flex gap-3 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="shrink-0 w-[108px] sm:w-[120px]">
          <div className="w-full aspect-square rounded-2xl skeleton-pulse" />
          <div className="mt-2 h-3 w-4/5 rounded skeleton-pulse" />
          <div className="mt-1.5 h-2.5 w-1/2 rounded skeleton-pulse" />
        </div>
      ))}
    </div>
  );
}

export function FeedSkeletonGrid() {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
      aria-busy="true"
      aria-label="Loading items"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card-surface overflow-hidden">
          <div className="aspect-[4/3] w-full skeleton-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-5 w-3/4 rounded-lg skeleton-pulse" />
            <div className="flex items-center gap-2">
              <div className="h-3.5 w-1/3 rounded skeleton-pulse" />
              <div className="h-3.5 w-1/4 rounded skeleton-pulse" />
            </div>
            <div className="pt-2 grid grid-cols-4 gap-2">
              <div className="h-10 rounded-xl skeleton-pulse" />
              <div className="h-10 rounded-xl skeleton-pulse" />
              <div className="h-10 rounded-xl skeleton-pulse" />
              <div className="h-10 rounded-xl skeleton-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminSkeletonList() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading moderation items">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card-surface p-4 flex flex-col sm:flex-row gap-4">
          <div className="w-full sm:w-28 h-28 rounded-2xl skeleton-pulse shrink-0" />
          <div className="flex-1 space-y-2.5 py-1">
            <div className="h-5 w-2/3 rounded-lg skeleton-pulse" />
            <div className="h-3.5 w-1/2 rounded skeleton-pulse" />
            <div className="h-3.5 w-1/3 rounded skeleton-pulse" />
            <div className="pt-2 flex gap-2">
              <div className="h-9 w-28 rounded-xl skeleton-pulse" />
              <div className="h-9 w-24 rounded-xl skeleton-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
