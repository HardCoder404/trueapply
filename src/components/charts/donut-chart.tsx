"use client";

import { useState } from "react";

import { share } from "./scale";

export type DonutSegment = { label: string; value: number; color: string };

const size = 120;
const thickness = 16;
const radius = (size - thickness) / 2;
const circumference = 2 * Math.PI * radius;
// About 2px of card between neighbours at the size the ring is drawn.
const gap = 1.5;

type Arc = DonutSegment & { index: number; start: number; length: number };

// One whole split into a few parts. The legend lists every figure, so the
// ring never has to be read by angle; pointing at a part puts it in the middle.
// The legend sits beside the ring only where the panel leaves it room for the
// longest stage name.
export function DonutChart({
  title,
  segments,
  unit,
}: {
  title: string;
  segments: DonutSegment[];
  unit: [singular: string, plural: string];
}) {
  const [active, setActive] = useState<number | null>(null);
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const arcs = segments.reduce<Arc[]>((list, segment, index) => {
    if (!segment.value) return list;
    const previous = list[list.length - 1];
    const start = previous ? previous.start + previous.length : 0;
    const length = (segment.value / total) * circumference;
    return [...list, { ...segment, index, start, length }];
  }, []);
  const focus = active === null ? null : segments[active];
  const hold = (index: number | null) => () => setActive(index);

  return (
    <figure className="@container">
      <div className="flex flex-col items-center gap-6 @[23rem]:flex-row">
        <div className="relative size-40 shrink-0">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}
            className="size-full -rotate-90"
          >
            {total === 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={thickness}
                className="stroke-chart-grid"
              />
            )}
            {arcs.map((arc) => (
              <circle
                key={arc.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(0.5, arc.length - (arcs.length > 1 ? gap : 0))} ${circumference}`}
                strokeDashoffset={-arc.start}
                style={{ stroke: arc.color }}
                className={`transition-opacity ${active === null || active === arc.index ? "" : "opacity-35"}`}
                onPointerEnter={hold(arc.index)}
                onPointerLeave={hold(null)}
              />
            ))}
          </svg>
          <p className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            <span className="block text-3xl font-bold tracking-tight">
              {focus ? focus.value : total}
            </span>
            <span className="mx-auto block max-w-24 text-xs text-muted-foreground">
              {focus ? focus.label : total === 1 ? unit[0] : unit[1]}
            </span>
          </p>
        </div>

        <ul className="w-full min-w-0 text-sm">
          {segments.map((segment, index) => (
            <li
              key={segment.label}
              tabIndex={0}
              onPointerEnter={hold(index)}
              onPointerLeave={hold(null)}
              onFocus={hold(index)}
              onBlur={hold(null)}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${active === index ? "bg-secondary" : ""}`}
            >
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: segment.color }}
              />
              <span
                className={`min-w-0 flex-1 truncate ${segment.value ? "" : "text-muted-foreground"}`}
              >
                {segment.label}
              </span>
              <span className="font-semibold tabular-nums">{segment.value}</span>
              <span className="w-9 text-right text-xs text-muted-foreground tabular-nums">
                {share(segment.value, total)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}
