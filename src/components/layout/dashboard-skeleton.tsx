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

// The two overview pages: heading, the band of headline numbers, then charts.
export function OverviewSkeleton() {
  return (
    <div aria-hidden className="space-y-8 motion-safe:animate-pulse">
      <div className="space-y-3">
        <div className="h-3 w-16 rounded-full bg-muted" />
        <div className="h-9 w-56 rounded-full bg-muted" />
        <div className="h-4 w-72 rounded-full bg-muted" />
      </div>
      <div className="h-56 rounded-3xl border border-border bg-card lg:h-32" />
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="h-80 rounded-3xl border border-border bg-card" />
        <div className="h-80 rounded-3xl border border-border bg-card" />
      </div>
    </div>
  );
}
