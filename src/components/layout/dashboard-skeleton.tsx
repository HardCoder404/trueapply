export function DashboardSkeleton() {
  return (
    <div aria-hidden className="space-y-10 motion-safe:animate-pulse">
      <div className="space-y-3">
        <div className="h-3 w-16 rounded-full bg-muted" />
        <div className="h-9 w-56 rounded-full bg-muted" />
        <div className="h-4 w-72 rounded-full bg-muted" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="h-40 rounded-3xl border border-border bg-card" />
        <div className="h-40 rounded-3xl border border-border bg-card" />
      </div>
    </div>
  );
}

// The two overview pages: the header band, the headline numbers, then charts.
export function OverviewSkeleton() {
  return (
    <div aria-hidden className="space-y-4 motion-safe:animate-pulse lg:space-y-5">
      <div className="h-80 rounded-3xl bg-muted" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {[0, 1, 2, 3].map((tile) => (
          <div key={tile} className="h-28 rounded-3xl border border-border bg-card" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-5">
        <div className="h-80 rounded-3xl border border-border bg-card" />
        <div className="h-80 rounded-3xl border border-border bg-card" />
      </div>
    </div>
  );
}
