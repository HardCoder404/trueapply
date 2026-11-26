import { matchWeights } from "../matching";

const labels = {
  skillMatch: "Skill match",
  performance: "Challenge performance",
  trajectory: "Trajectory fit",
} as const;

export function MatchFactors({
  factors,
}: {
  factors: { skillMatch: number; performance: number; trajectory: number };
}) {
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
      {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
        <div key={key} className="rounded-2xl bg-muted/70 p-3">
          <dt className="text-[11px] leading-snug font-medium text-muted-foreground">
            {labels[key]}
            <span className="tabular-nums">
              {" "}
              · {Math.round(matchWeights[key] * 100)}%
            </span>
          </dt>
          <dd className="mt-1 text-lg font-bold tracking-tight tabular-nums">
            {factors[key]}
          </dd>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border" aria-hidden>
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${factors[key]}%` }}
            />
          </div>
        </div>
      ))}
    </dl>
  );
}
