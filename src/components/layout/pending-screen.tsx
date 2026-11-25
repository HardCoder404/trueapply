export function PendingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-1 items-center justify-center py-24"
    >
      <span className="inline-flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
        <span className="size-2 animate-pulse rounded-full bg-brand" />
        {label}
      </span>
    </div>
  );
}
