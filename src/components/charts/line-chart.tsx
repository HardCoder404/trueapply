export type LinePoint = { label: string; value: number };

// Line chart drawn with a plain SVG path: no chart library.
export function LineChart({
  points,
  max = 100,
  title,
  id = "line",
}: {
  points: LinePoint[];
  max?: number;
  title: string;
  id?: string;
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
  const area =
    coords.length > 1
      ? `${path} L${coords[coords.length - 1][0].toFixed(1)} ${height} L${pad} ${height} Z`
      : "";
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
        <defs>
          <linearGradient id={`${id}-stroke`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#4f7cff" />
            <stop offset="1" stopColor="#b06bf7" />
          </linearGradient>
          <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#8b7cf6" stopOpacity="0.28" />
            <stop offset="1" stopColor="#8b7cf6" stopOpacity="0" />
          </linearGradient>
        </defs>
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
        {area && <path d={area} fill={`url(#${id}-fill)`} />}
        {points.length > 1 && (
          <path
            d={path}
            fill="none"
            stroke={`url(#${id}-stroke)`}
            strokeWidth={2.5}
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
            r={3.5}
            className="fill-card stroke-primary"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs font-medium text-muted-foreground">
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
