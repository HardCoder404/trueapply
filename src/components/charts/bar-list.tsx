import Link from "next/link";

import { cn } from "@/lib/utils";

export type BarRow = { label: string; value: number; detail?: string; href?: string };

// Ranked horizontal bars on one baseline. One series, so one colour.
export function BarList({
  rows,
  max,
  unit = "",
  className,
}: {
  rows: BarRow[];
  max?: number;
  // Appended to each value: one suffix, or a singular and plural pair.
  unit?: string | [singular: string, plural: string];
  className?: string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  const suffix = (value: number) =>
    typeof unit === "string" ? unit : ` ${value === 1 ? unit[0] : unit[1]}`;
  return (
    <ol className={cn("space-y-3.5", className)}>
      {rows.map((row) => (
        <li key={row.href ?? row.label}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
            {row.href ? (
              <Link
                href={row.href}
                className="tap-target min-w-0 truncate font-medium underline-offset-4 hover:underline"
              >
                {row.label}
              </Link>
            ) : (
              <span className="min-w-0 truncate">{row.label}</span>
            )}
            <span className="shrink-0 tabular-nums">
              {row.value}
              {suffix(row.value)}
              {row.detail && (
                <span className="text-muted-foreground"> · {row.detail}</span>
              )}
            </span>
          </div>
          <div className="mt-2 h-2" aria-hidden>
            {row.value > 0 && (
              <div
                className="h-2 min-w-1 rounded-r-[4px] bg-chart-1"
                style={{ width: `${Math.min(100, (row.value / top) * 100)}%` }}
              />
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
