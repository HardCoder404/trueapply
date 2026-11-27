import { useId } from "react";

import { cn } from "@/lib/utils";

// A score out of 100 as a ring with the number inside. Null draws the dashed
// ring of a skill that has no score yet. Size and type scale come from the
// class name.
export function ScoreRing({
  value,
  className,
}: {
  value: number | null;
  className?: string;
}) {
  const gradient = useId();

  return (
    <span
      className={cn(
        "relative grid size-16 shrink-0 place-items-center text-lg font-bold tracking-tight tabular-nums",
        className,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 36 36"
        className="absolute inset-0 size-full -rotate-90"
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6f8cff" />
            <stop offset="1" stopColor="#c56bf0" />
          </linearGradient>
        </defs>
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          strokeWidth="3"
          className={
            value == null
              ? "stroke-border [stroke-dasharray:2.4_2.6]"
              : "stroke-chart-1/12"
          }
        />
        {value != null && value > 0 && (
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            stroke={`url(#${gradient})`}
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - Math.min(100, value)}
            className="motion-safe:animate-draw"
          />
        )}
      </svg>
      {value == null ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span>
          {value}
          <span className="sr-only"> out of 100</span>
        </span>
      )}
    </span>
  );
}
