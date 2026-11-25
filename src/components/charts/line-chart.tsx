export type LinePoint = { label: string; value: number };

// Monochrome line chart drawn with a plain SVG path: no chart library, no colour.
export function LineChart({
  points,
  max = 100,
  title,
}: {
  points: LinePoint[];
  max?: number;
  title: string;
}) {
  const width = 320;
  const height = 96;
  const pad = 6;
  const step = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;
  const y = (value: number) => height - pad - (value / max) * (height - pad * 2);
  const coords = points.map((p, i) => [pad + i * step, y(p.value)] as const);
  const path = coords
    .map(([x, yy], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${yy.toFixed(1)}`)
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <figure>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full"
        role="img"
        aria-label={`${title}: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}
        preserveAspectRatio="none"
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={pad}
            x2={width - pad}
            y1={y(max * f)}
            y2={y(max * f)}
            className="stroke-foreground/10"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {points.length > 1 && (
          <path
            d={path}
            fill="none"
            className="stroke-foreground"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {coords.map(([x, yy], i) => (
          <circle
            key={i}
            cx={x}
            cy={yy}
            r={3}
            className="fill-foreground"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        <span>
          {first?.label} · {first?.value}
        </span>
        {points.length > 1 && (
          <span>
            {last.label} · {last.value}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
