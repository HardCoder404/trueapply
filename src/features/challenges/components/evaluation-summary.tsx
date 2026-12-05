import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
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
  endedEarly = false,
  feedback,
  breakdown,
}: {
  score: number;
  codeScore?: number | null;
  authorship?: number | null;
  aiAllowed?: boolean;
  endedEarly?: boolean;
  feedback: string;
  breakdown: EvaluationBreakdown;
}) {
  // Submissions graded before the defence round existed only have one number.
  const verified = codeScore != null && authorship != null;
  const weight = verified ? authorshipWeight(authorship) : 100;

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <div className="ink-panel flex flex-col rounded-3xl p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold text-white/80">
            {verified ? "Verified score" : "Skill score"}
          </span>
          {endedEarly && (
            <span className="inline-flex h-6 items-center rounded-full bg-red-500/20 px-2.5 text-xs font-semibold text-red-300">
              Ended early
            </span>
          )}
        </div>
        <p className="mt-3 flex items-baseline gap-1.5">
          <span className="text-gradient text-7xl font-bold tracking-tight tabular-nums">
            {score}
          </span>
          <span className="text-lg text-white/50">/100</span>
        </p>

        {verified && (
          <>
            <dl className="mt-6 mb-5 space-y-4 border-t border-white/10 pt-5">
              <Meter label="Code score" value={codeScore} />
              <Meter label="Authorship" value={authorship} />
            </dl>
            <p className="mt-auto rounded-2xl bg-white/[0.06] px-4 py-3 text-sm leading-relaxed text-white/70">
              {endedEarly ? (
                <>
                  The test ended for leaving, so it ranks at{" "}
                  <strong className="text-white">0</strong>.
                </>
              ) : (
                <>
                  Code score <strong className="text-white">{codeScore}</strong> counted
                  at <strong className="text-white">{weight}%</strong> ={" "}
                  <strong className="text-white">{score}</strong>
                </>
              )}
            </p>
          </>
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

        <p className="text-[15px] leading-relaxed">{feedback}</p>

        <div
          className={cn(
            "grid gap-4",
            breakdown.strengths.length > 0 &&
              breakdown.gaps.length > 0 &&
              "sm:grid-cols-2",
          )}
        >
          <Notes title="What worked" tone="success" items={breakdown.strengths} />
          <Notes title="What to tighten" tone="warning" items={breakdown.gaps} />
        </div>
      </div>

      {verified && (
        <dl className="grid gap-x-8 gap-y-3 rounded-2xl border border-border bg-card p-5 text-xs leading-relaxed text-muted-foreground sm:grid-cols-3 lg:col-span-2">
          <div>
            <dt className="font-semibold text-foreground">Code score</dt>
            <dd>
              {aiAllowed
                ? "The rubric, applied to the review: defects caught in the AI draft and how they were fixed."
                : "The rubric. Quality, edge cases and readability count only once some of the task works."}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">Authorship</dt>
            <dd>
              {aiAllowed
                ? "AI tools were allowed, so it comes from the explain-your-code round alone."
                : "40% how the attempt went (pastes, warnings, how the code grew), 60% the explain-your-code round."}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">Verified score</dt>
            <dd>
              The code score counts in full at authorship 85 or more and at 30% with none.
              A test ended for leaving ranks at zero.
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

// The share of the code score that counts, from verifiedScore in authorship.ts.
function authorshipWeight(authorship: number) {
  return Math.round((0.3 + 0.7 * Math.min(1, authorship / 85)) * 100);
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <dt className="text-white/60">{label}</dt>
        <dd className="font-semibold tabular-nums">
          {value}
          <span className="font-normal text-white/40">/100</span>
        </dd>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <div className="h-full rounded-full bg-brand" style={{ width: `${value}%` }} />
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
