// The workspace's outline while it loads, so nothing jumps when it lands.
export function CoachSkeleton() {
  return (
    <div
      aria-hidden
      className="grid h-[calc(100dvh-13rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-border bg-card shadow-soft lg:h-[calc(100dvh-17rem)] lg:min-h-[38rem] lg:grid-cols-[17.5rem_minmax(0,1fr)]"
    >
      <div className="hidden space-y-3 border-r border-border bg-muted/30 p-3 lg:block">
        <div className="h-10 animate-pulse rounded-full bg-muted" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-8 animate-pulse rounded-xl bg-muted/70" />
        ))}
      </div>
      <div className="flex flex-col">
        <div className="h-14 border-b border-border" />
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="size-12 animate-pulse rounded-full bg-muted" />
          <div className="h-6 w-72 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="border-t border-border p-3">
          <div className="mx-auto h-14 max-w-3xl animate-pulse rounded-2xl bg-muted/70" />
        </div>
      </div>
    </div>
  );
}
