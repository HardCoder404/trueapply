import { share } from "./scale";

export type Segment = { label: string; value: number; color: string };

// One whole split into a few parts: a thin bar, with the names and figures in
// the legend beside it.
export function SegmentedBar({
  title,
  segments,
}: {
  title: string;
  segments: Segment[];
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const summary = segments
    .map((segment) => `${segment.label} ${segment.value}`)
    .join(", ");

  return (
    <figure>
      <div
        role="img"
        aria-label={`${title}: ${summary}`}
        className="flex h-2 gap-0.5 overflow-hidden rounded-full"
      >
        {total === 0 ? (
          <span className="h-full flex-1 bg-chart-grid" />
        ) : (
          segments
            .filter((segment) => segment.value > 0)
            .map((segment) => (
              <span
                key={segment.label}
                title={`${segment.label}: ${segment.value} (${share(segment.value, total)}%)`}
                className="h-full min-w-1 basis-0"
                style={{ flexGrow: segment.value, background: segment.color }}
              />
            ))
        )}
      </div>
      <figcaption>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
          {segments.map((segment) => (
            <li key={segment.label} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: segment.color }}
              />
              <span className="text-muted-foreground">{segment.label}</span>
              <span className="font-semibold tabular-nums">{segment.value}</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
