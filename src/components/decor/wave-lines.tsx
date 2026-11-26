import { cn } from "@/lib/utils";

type Variant = "arc" | "fan" | "loop";
type Point = [number, number];

type WaveLinesProps = {
  variant?: Variant;
  lines?: number;
  flip?: "x" | "y";
  className?: string;
};

type Bundle = {
  // Centerline as one cubic bezier in a 1000 x 1000 box.
  c: [Point, Point, Point, Point];
  // Tube radius at each control point, so a bundle can start tight and fan out.
  r: [number, number, number, number];
  // Turns of twist along the length (in half-turns) and where the twist starts.
  twist: number;
  phase: number;
};

const bundles: Record<Variant, Bundle> = {
  // Enters from the top, sweeps down and leaves through the left edge.
  arc: {
    c: [
      [640, -60],
      [640, 300],
      [300, 640],
      [-60, 640],
    ],
    r: [50, 90, 130, 150],
    twist: 1.4,
    phase: 0.2,
  },
  // Enters from the right, curls down and leaves through the bottom.
  fan: {
    c: [
      [1060, 100],
      [300, 180],
      [260, 720],
      [820, 1060],
    ],
    r: [60, 120, 150, 120],
    twist: 1.3,
    phase: 0.6,
  },
  // A half loop open to the right: in from the right edge, out through it again.
  loop: {
    c: [
      [1060, 60],
      [-140, 120],
      [-140, 880],
      [1060, 940],
    ],
    r: [70, 120, 130, 90],
    twist: 1.6,
    phase: 0,
  },
};

// Yellow on the outside, pink and purple through the middle, blue and cyan inside.
const palette = ["#ffd166", "#ff9ecf", "#c58bff", "#7f9cff", "#8fe3ff"];

function channel(hex: string, index: number) {
  return parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
}

function mix(a: string, b: string, t: number) {
  const parts = [0, 1, 2].map((index) =>
    Math.round(channel(a, index) + (channel(b, index) - channel(a, index)) * t)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${parts.join("")}`;
}

function colorAt(t: number) {
  const scaled = t * (palette.length - 1);
  const index = Math.min(Math.floor(scaled), palette.length - 2);
  return mix(palette[index], palette[index + 1], scaled - index);
}

// Unit normals of the control polygon, one per control point.
function normals([p0, p1, p2, p3]: Bundle["c"]): Point[] {
  const directions: Point[] = [
    [p1[0] - p0[0], p1[1] - p0[1]],
    [p2[0] - p0[0], p2[1] - p0[1]],
    [p3[0] - p1[0], p3[1] - p1[1]],
    [p3[0] - p2[0], p3[1] - p2[1]],
  ];
  return directions.map(([dx, dy]) => {
    const length = Math.hypot(dx, dy) || 1;
    return [-dy / length, dx / length];
  });
}

// Every strand sits at its own angle around a tube that follows the centerline.
// The angle advances along the length, so strands cross each other and pile up
// at the edges the way the string-art ribbons in the reference do.
function strand(bundle: Bundle, angle: number, normal: Point[]) {
  const points = bundle.c.map(([x, y], k) => {
    const theta = (bundle.phase + (bundle.twist * k) / 3) * Math.PI;
    const offset = bundle.r[k] * Math.cos(angle + theta);
    return `${(x + offset * normal[k][0]).toFixed(0)} ${(y + offset * normal[k][1]).toFixed(0)}`;
  });
  return `M ${points[0]} C ${points[1]}, ${points[2]}, ${points[3]}`;
}

export function WaveLines({
  variant = "arc",
  lines = 64,
  flip,
  className,
}: WaveLinesProps) {
  const bundle = bundles[variant];
  const normal = normals(bundle.c);

  return (
    <svg
      aria-hidden
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      fill="none"
      className={cn(
        "pointer-events-none select-none",
        flip === "x" && "-scale-x-100",
        flip === "y" && "-scale-y-100",
        className,
      )}
    >
      {Array.from({ length: lines }, (_, index) => {
        const angle = (2 * Math.PI * index) / lines;
        return (
          <path
            key={index}
            d={strand(bundle, angle, normal)}
            stroke={colorAt((Math.cos(angle) + 1) / 2)}
            strokeOpacity={0.6}
            strokeWidth={0.8}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </svg>
  );
}
