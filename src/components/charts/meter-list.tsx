import type { ReactNode } from "react";

export type MeterRow = {
  id: string;
  label: ReactNode;
  value: number;
  detail?: string;
};

// One score per named row, each against the same limit. The track is a lighter
// wash of the fill so the whole bar reads as one thing.
export function MeterList({ rows, max = 100 }: { rows: MeterRow[]; max?: number }) {
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-medium">
              {row.label}
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-semibold">{row.value}</span>
              {row.detail && (
                <span className="text-muted-foreground"> · {row.detail}</span>
              )}
            </span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-chart-1/15"
            aria-hidden
          >
            <div
              className="h-full rounded-full bg-chart-1"
              style={{ width: `${Math.min(100, (row.value / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
