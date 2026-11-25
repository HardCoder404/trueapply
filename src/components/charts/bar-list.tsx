export type BarRow = { label: string; value: number; detail?: string };

export function BarList({
  rows,
  max,
  unit = "",
}: {
  rows: BarRow[];
  max?: number;
  unit?: string;
}) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ol className="space-y-3">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 truncate">{row.label}</span>
            <span className="shrink-0 font-mono tabular-nums">
              {row.value}
              {unit}
              {row.detail && (
                <span className="text-muted-foreground"> · {row.detail}</span>
              )}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-muted" aria-hidden>
            <div
              className="h-1.5 rounded-full bg-foreground"
              style={{ width: `${Math.min(100, (row.value / top) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
