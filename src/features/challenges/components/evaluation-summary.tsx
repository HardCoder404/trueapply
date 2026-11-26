import { Badge } from "@/components/ui/badge";
import type { EvaluationBreakdown } from "@/db/schema";

const dimensions: Array<{ key: keyof EvaluationBreakdown; label: string; max: number }> =
  [
    { key: "correctness", label: "Correctness", max: 40 },
    { key: "quality", label: "Code quality", max: 25 },
    { key: "edgeCases", label: "Edge cases", max: 20 },
    { key: "readability", label: "Readability", max: 15 },
  ];

export function EvaluationSummary({
  score,
  codeScore,
  authorship,
  aiAllowed = false,
  feedback,
  breakdown,
}: {
  score: number;
  codeScore?: number | null;
  authorship?: number | null;
  aiAllowed?: boolean;
  feedback: string;
  breakdown: EvaluationBreakdown;
}) {
  // Submissions graded before the defence round existed only have one number.
  const verified = codeScore != null && authorship != null;

  return (
    <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
      <div className="ink-panel flex flex-col items-start justify-center rounded-3xl p-6 sm:p-7 lg:w-60">
        <span className="inline-flex h-7 items-center rounded-full bg-white/10 px-3 text-xs font-semibold">
          {verified ? "Verified score" : "Skill score"}
        </span>
        <span className="mt-4 text-6xl font-bold tracking-tight tabular-nums">
          <span className="text-gradient">{score}</span>
        </span>
        <span className="mt-1 text-sm text-white/60">out of 100</span>
        {verified && (
          <dl className="mt-5 grid w-full grid-cols-2 gap-3 border-t border-white/10 pt-4">
            <div>
              <dt className="text-xs text-white/60">Code score</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{codeScore}</dd>
            </div>
            <div>
              <dt className="text-xs text-white/60">Authorship</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{authorship}</dd>
            </div>
          </dl>
        )}
      </div>

      <div className="space-y-6">
        <ul className="grid gap-4 sm:grid-cols-2">
          {dimensions.map(({ key, label, max }) => {
            const value = breakdown[key] as number;
            return (
              <li key={key} className="space-y-2">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {value} / {max}
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  aria-hidden
                >
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${(value / max) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        {verified && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {aiAllowed
              ? "The rubric scores the review: the defects caught in the AI draft and how they were fixed. AI tools were allowed, so authorship comes from the explain-your-code round alone."
              : "The rubric scores the code. Authorship is how sure the platform is that the candidate wrote and understands it, from how the attempt went and the explain-your-code round."}{" "}
            The verified score is the code score scaled by that confidence, and it is the
            number that ranks.
          </p>
        )}

        <p className="text-[15px] leading-relaxed">{feedback}</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Notes title="What worked" tone="success" items={breakdown.strengths} />
          <Notes title="What to tighten" tone="warning" items={breakdown.gaps} />
        </div>
      </div>
    </div>
  );
}

function Notes({
  title,
  tone,
  items,
}: {
  title: string;
  tone: "success" | "warning";
  items: string[];
}) {
  if (!items.length) return null;
  return (
    <div>
      <Badge asChild variant={tone} className="h-7 px-3 font-semibold">
        <h3>{title}</h3>
      </Badge>
      <ul className="mt-3 space-y-2 text-sm">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
