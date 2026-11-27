import type { CSSProperties } from "react";

import { niceMax } from "./scale";

export type Column = { label: string; value: number; hint?: string };

// A handful of counts side by side. Each column carries its value on the cap,
// and says the rest on hover or focus.
export function ColumnChart({
  title,
  columns,
  unit,
}: {
  title: string;
  columns: Column[];
  unit: [singular: string, plural: string];
}) {
  const top = niceMax(Math.max(0, ...columns.map((column) => column.value)));

  return (
    <figure>
      <ul
        aria-label={title}
        className="grid h-44 auto-cols-fr grid-flow-col gap-2 border-b border-border sm:gap-4"
      >
        {columns.map((column) => (
          <li
            key={column.label}
            tabIndex={0}
            aria-label={`${column.label}: ${column.value} ${column.value === 1 ? unit[0] : unit[1]}`}
            className="group relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            style={{ "--h": column.value / top } as CSSProperties}
          >
            <span
              className={`absolute inset-x-0 bottom-[calc((100%-1.5rem)*var(--h)+0.25rem)] text-center text-xs font-semibold tabular-nums ${column.value ? "" : "text-muted-foreground"}`}
            >
              {column.value}
            </span>
            <span className="absolute inset-x-0 bottom-0 mx-auto h-[calc((100%-1.5rem)*var(--h))] w-full max-w-6 rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-80" />
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max max-w-44 -translate-x-1/2 rounded-xl border border-border bg-popover px-3 py-1.5 text-center text-xs shadow-soft group-hover:block group-focus-visible:block"
            >
              <span className="font-semibold tabular-nums">
                {column.value} {column.value === 1 ? unit[0] : unit[1]}
              </span>{" "}
              <span className="text-muted-foreground">{column.hint ?? column.label}</span>
            </span>
          </li>
        ))}
      </ul>
      <div
        aria-hidden
        className="mt-2 grid auto-cols-fr grid-flow-col gap-2 text-center text-xs text-muted-foreground tabular-nums sm:gap-4"
      >
        {columns.map((column) => (
          <span key={column.label}>{column.label}</span>
        ))}
      </div>
    </figure>
  );
}
