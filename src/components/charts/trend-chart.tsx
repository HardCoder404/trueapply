"use client";

import { useId, useState, type KeyboardEvent, type PointerEvent } from "react";

import { niceMax } from "./scale";

export type TrendSeries = { name: string; color: string; values: number[] };
export type TrendPoint = { label: string; title?: string; note?: string };

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

// Lines over an ordered run of points. Positions are percentages of the plot,
// so the chart is right at any size without measuring it: the SVG only draws
// the strokes, while dots, labels and the readout are ordinary elements. In a
// panel taller than the chart needs, the plot grows to fill it.
export function TrendChart({
  title,
  points,
  series,
  max,
}: {
  title: string;
  points: TrendPoint[];
  series: TrendSeries[];
  max?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const fade = useId();
  const count = points.length;
  const last = count - 1;
  const top = max ?? niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const x = (index: number) => (count === 1 ? 50 : (index / last) * 100);
  const y = (value: number) => 100 - (clamp(value, 0, top) / top) * 100;
  const path = (values: number[]) =>
    values
      .map(
        (value, index) =>
          `${index ? "L" : "M"}${x(index).toFixed(2)} ${y(value).toFixed(2)}`,
      )
      .join(" ");

  // The pointer only has to be nearest to a point, never on the line.
  function track(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setActive(clamp(Math.round(ratio * last), 0, last));
  }

  function step(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      setActive(null);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const move = event.key === "ArrowRight" ? 1 : -1;
      setActive((current) => clamp((current ?? last) + move, 0, last));
    }
  }

  const shown = active === null ? null : points[active];
  const sparse = count <= 14;
  const middle = Math.floor(last / 2);
  const lead = series[0];
  // Drawn back to front, so the first series ends up on top where lines meet.
  const layers = [...series].reverse();
  const showMiddle =
    count >= 5 &&
    points[middle].label !== points[0].label &&
    points[middle].label !== points[last].label;

  return (
    <figure className="flex flex-1 flex-col">
      {series.length > 1 && (
        <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {series.map((s) => (
            <li key={s.name} className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-0.5 w-4 shrink-0 rounded-full"
                style={{ background: s.color }}
              />
              <span className="text-muted-foreground">{s.name}</span>
              <span className="font-semibold tabular-nums">{s.values[last]}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid flex-1 grid-cols-[1.75rem_1fr] grid-rows-[1fr_auto] gap-x-2">
        <div
          aria-hidden
          className="relative min-h-48 text-right text-[11px] text-muted-foreground tabular-nums sm:min-h-56 lg:min-h-64"
        >
          {[top, top / 2, 0].map((tick, index) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2 leading-none"
              style={{ top: `${index * 50}%` }}
            >
              {tick}
            </span>
          ))}
        </div>

        <div
          role="group"
          aria-roledescription="chart"
          aria-label={`${title}. Arrow keys step through the points.`}
          tabIndex={0}
          onPointerMove={track}
          onPointerDown={track}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive((current) => current ?? last)}
          onBlur={() => setActive(null)}
          onKeyDown={step}
          className="relative min-h-48 touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:min-h-56 lg:min-h-64"
        >
          {[0, 50, 100].map((line) => (
            <span
              key={line}
              aria-hidden
              className={`absolute inset-x-0 h-px ${line === 100 ? "bg-border" : "bg-chart-grid"}`}
              style={{ top: `${line}%` }}
            />
          ))}

          <svg
            aria-hidden
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            <defs>
              <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopOpacity={0.26} style={{ stopColor: lead.color }} />
                <stop offset="1" stopOpacity={0} style={{ stopColor: lead.color }} />
              </linearGradient>
            </defs>
            {count > 1 && (
              <path d={`${path(lead.values)} L100 100 L0 100 Z`} fill={`url(#${fade})`} />
            )}
            {count > 1 &&
              layers.map((s) => (
                <path
                  key={s.name}
                  d={path(s.values)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
          </svg>

          {active !== null && (
            <span
              aria-hidden
              className="absolute inset-y-0 w-px bg-foreground/25"
              style={{ left: `${x(active)}%` }}
            />
          )}

          {layers.map((s) =>
            s.values.map(
              (value, index) =>
                (sparse || index === active || index === last) && (
                  <span
                    key={`${s.name}-${index}`}
                    aria-hidden
                    className="absolute size-2 -translate-1/2 rounded-full ring-2 ring-card"
                    style={{
                      left: `${x(index)}%`,
                      top: `${y(value)}%`,
                      background: s.color,
                    }}
                  />
                ),
            ),
          )}

          {shown && active !== null && (
            <div
              aria-hidden
              className="pointer-events-none absolute top-1 z-10 w-max max-w-52 rounded-2xl border border-border bg-popover px-3 py-2 text-xs shadow-soft"
              style={
                x(active) > 55
                  ? { right: `calc(${100 - x(active)}% + 0.75rem)` }
                  : { left: `calc(${x(active)}% + 0.75rem)` }
              }
            >
              {shown.title && <p className="font-semibold text-pretty">{shown.title}</p>}
              <p className="text-muted-foreground">{shown.note ?? shown.label}</p>
              <ul className="mt-1.5 space-y-1">
                {series.map((s) => (
                  <li key={s.name} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-0.5 w-3 shrink-0 rounded-full"
                      style={{ background: s.color }}
                    />
                    <span className="font-semibold tabular-nums">{s.values[active]}</span>
                    <span className="text-muted-foreground">{s.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <span />
        <div
          aria-hidden
          className="relative mt-2 h-4 text-[11px] text-muted-foreground tabular-nums"
        >
          {count === 1 ? (
            <span className="absolute left-1/2 -translate-x-1/2">{points[0].label}</span>
          ) : (
            <>
              <span className="absolute left-0">{points[0].label}</span>
              {showMiddle && (
                <span
                  className="absolute -translate-x-1/2 max-sm:hidden"
                  style={{ left: `${x(middle)}%` }}
                >
                  {points[middle].label}
                </span>
              )}
              <span className="absolute right-0">{points[last].label}</span>
            </>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {shown && active !== null
          ? `${shown.title ?? shown.label}: ${series.map((s) => `${s.name} ${s.values[active]}`).join(", ")}`
          : ""}
      </p>
      {/* A table ignores the 1px box of sr-only and would widen the page, so
          the wrapper is what gets hidden. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Point</th>
              {series.map((s) => (
                <th key={s.name} scope="col">
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={index}>
                <th scope="row">
                  {point.title ? `${point.title}, ${point.label}` : point.label}
                </th>
                {series.map((s) => (
                  <td key={s.name}>{s.values[index]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
