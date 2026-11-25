import { cn } from "@/lib/utils";

type Variant = "sweep" | "ribbon" | "fan";

type WaveLinesProps = {
  variant?: Variant;
  lines?: number;
  className?: string;
  id?: string;
};

const palettes: Record<Variant, string[]> = {
  sweep: ["#a78bfa", "#f0abfc", "#fde68a", "#67e8f9"],
  ribbon: ["#67e8f9", "#a78bfa", "#f0abfc", "#fde68a"],
  fan: ["#fde68a", "#f0abfc", "#a78bfa", "#67e8f9"],
};

// Each variant is one bezier that gets nudged per line, so the bundle stays
// tight at one end and fans out at the other, like the string-art ribbons in
// the reference design.
function linePath(variant: Variant, t: number) {
  switch (variant) {
    case "sweep":
      return `M ${660 + 10 * t} ${-60 + 26 * t} C ${440 + 30 * t} ${70 + 40 * t}, ${600 - 60 * t} ${330 + 50 * t}, ${330 - 20 * t} ${400 + 70 * t} S ${80 - 30 * t} ${470 + 150 * t}, -60 ${600 + 60 * t}`;
    case "ribbon":
      return `M -40 ${120 + 13 * t} C 150 ${10 + 70 * t}, 330 ${430 - 80 * t}, 640 ${210 + 13 * t}`;
    case "fan":
      return `M -40 ${640 - 6 * t} C 120 ${540 - 20 * t}, 300 ${440 - 50 * t}, 640 ${320 - 110 * t}`;
  }
}

export function WaveLines({
  variant = "sweep",
  lines = 34,
  className,
  id = "a",
}: WaveLinesProps) {
  const gradientId = `wave-${variant}-${id}`;
  const stops = palettes[variant];

  return (
    <svg
      aria-hidden
      viewBox="0 0 600 600"
      fill="none"
      className={cn("pointer-events-none select-none", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
          {stops.map((stop, index) => (
            <stop
              key={stop}
              offset={`${(index / (stops.length - 1)) * 100}%`}
              stopColor={stop}
            />
          ))}
        </linearGradient>
      </defs>
      {Array.from({ length: lines }, (_, index) => {
        const t = index / (lines - 1);
        return (
          <path
            key={index}
            d={linePath(variant, t)}
            stroke={`url(#${gradientId})`}
            strokeWidth={0.8}
            strokeOpacity={0.3 + 0.5 * (1 - Math.abs(t - 0.5) * 2)}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}
