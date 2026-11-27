import { cn } from "@/lib/utils";

// Two thirds of a circle, open at the bottom, traced clockwise from the lower
// left to the lower right.
const arc = "M27.25 142 A84 84 0 1 1 172.75 142";

// One score out of 100 on a dial, drawn in white for the vivid score panel.
// Null shows the empty track of someone with no score yet.
export function ScoreDial({
  value,
  label,
  className,
}: {
  value: number | null;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("relative mx-auto w-full max-w-52", className)}>
      <svg
        viewBox="0 0 200 156"
        role="img"
        aria-label={
          value == null ? `${label}: none yet` : `${label}: ${value} out of 100`
        }
        className="w-full"
      >
        <path
          d={arc}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          className="stroke-white/20"
        />
        {value != null && value > 0 && (
          <path
            d={arc}
            fill="none"
            stroke="#fff"
            strokeWidth="14"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - Math.min(100, value)}
            className="drop-shadow-[0_0_10px_rgb(255_255_255_/_0.55)] motion-safe:animate-draw"
          />
        )}
      </svg>
      <p aria-hidden className="absolute inset-x-0 top-[36%] text-center">
        <span className="block text-6xl leading-none font-bold tracking-tight tabular-nums">
          {value ?? "—"}
        </span>
        <span className="mt-1 block text-sm font-medium text-white/90">
          {value == null ? "no score yet" : "out of 100"}
        </span>
      </p>
    </div>
  );
}
