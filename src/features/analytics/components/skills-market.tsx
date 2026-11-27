import Link from "next/link";

import { AiTag } from "@/features/challenges/components/ai-tag";

export type SkillRow = {
  skill: string;
  // Null for a skill that is still only a claim on the profile.
  score: number | null;
  ai?: boolean;
  standing?: string;
  openings?: number;
  medianLakhs?: number;
};

// Each skill once: what it scored, where that stands, and what the market
// offers for it. Claims sit in the same list with the way to verify them.
export function SkillsMarket({ rows }: { rows: SkillRow[] }) {
  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => (
        <li key={row.skill} className="py-4 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 font-semibold">
              <span className="truncate">{row.skill}</span>
              {row.ai && <AiTag />}
            </span>
            {row.score == null ? (
              <span className="shrink-0 text-sm text-muted-foreground">
                Not verified yet
              </span>
            ) : (
              <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                {row.score}
                <span className="text-sm font-normal text-muted-foreground"> / 100</span>
              </span>
            )}
          </div>

          <div
            aria-hidden
            className={`mt-2 h-2 overflow-hidden rounded-full ${row.score == null ? "border border-dashed border-border" : "bg-chart-1/15"}`}
          >
            {row.score != null && (
              <div
                className="h-full rounded-full bg-chart-1"
                style={{ width: `${Math.max(2, row.score)}%` }}
              />
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm text-muted-foreground">
            {row.score == null ? (
              <>
                <span>A graded challenge turns this claim into a score</span>
                <Link
                  href={`/jobs?q=${encodeURIComponent(row.skill)}`}
                  className="tap-target font-medium text-primary underline-offset-4 hover:underline"
                >
                  Find a role that tests it
                </Link>
              </>
            ) : (
              <>
                <span>{row.standing}</span>
                {row.openings ? (
                  <span>
                    <span className="font-medium text-foreground tabular-nums">
                      {row.openings}
                    </span>{" "}
                    open {row.openings === 1 ? "role" : "roles"} · median ₹
                    {row.medianLakhs}L
                  </span>
                ) : (
                  <span>No open role asks for it right now</span>
                )}
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
