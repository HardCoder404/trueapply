import type { ReactNode } from "react";

export type BandStat = { label: string; value: ReactNode; hint?: ReactNode };

// The headline numbers in one frame, split by hairlines: two across on a
// phone, four on a desktop.
export function StatBand({ label, stats }: { label: string; stats: BandStat[] }) {
  return (
    <dl
      aria-label={label}
      className="grid grid-cols-2 overflow-hidden rounded-3xl border border-border bg-card shadow-soft lg:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="min-w-0 border-border p-5 even:border-l sm:p-6 lg:[&:not(:first-child)]:border-l [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0"
        >
          <dt className="text-sm font-medium text-muted-foreground">{stat.label}</dt>
          <dd className="mt-2">
            <span className="block text-3xl font-bold tracking-tight">{stat.value}</span>
            {stat.hint && (
              <span className="mt-1 block text-sm text-pretty text-muted-foreground">
                {stat.hint}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
