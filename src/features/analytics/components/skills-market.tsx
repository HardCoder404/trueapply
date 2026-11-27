import Link from "next/link";

import { AiTag } from "@/features/challenges/components/ai-tag";

// Rows are ruled off from the one above, in one column or two.
const row =
  "border-t border-border py-4 first:border-t-0 first:pt-0 lg:[&:nth-child(2)]:border-t-0 lg:[&:nth-child(2)]:pt-0";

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
    <ul className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
      {rows.map((skill) => (
        <li key={skill.skill} className={row}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 font-semibold">
              <span className="truncate">{skill.skill}</span>
              {skill.ai && <AiTag />}
            </span>
            {skill.score == null ? (
              <span className="shrink-0 text-sm text-muted-foreground">
                Not verified yet
              </span>
            ) : (
              <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                {skill.score}
                <span className="text-sm font-normal text-muted-foreground"> / 100</span>
              </span>
            )}
          </div>

          <div
            aria-hidden
            className={`mt-2 h-2 overflow-hidden rounded-full ${skill.score == null ? "border border-dashed border-border" : "bg-chart-1/15"}`}
          >
            {skill.score != null && (
              <div
                className="h-full rounded-full bg-chart-1"
                style={{ width: `${Math.max(2, skill.score)}%` }}
              />
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm text-muted-foreground">
            {skill.score == null ? (
              <>
                <span>A graded challenge turns this claim into a score</span>
                <Link
                  href={`/jobs?q=${encodeURIComponent(skill.skill)}`}
                  className="tap-target font-medium text-primary underline-offset-4 hover:underline"
                >
                  Find a role that tests it
                </Link>
              </>
            ) : (
              <>
                <span>{skill.standing}</span>
                {skill.openings ? (
                  <span>
                    <span className="font-medium text-foreground tabular-nums">
                      {skill.openings}
                    </span>{" "}
                    open {skill.openings === 1 ? "role" : "roles"} · median ₹
                    {skill.medianLakhs}L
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
