import { ArrowRight, TrendingUp } from "lucide-react";
import Link from "next/link";

import { ScoreRing } from "@/components/charts/score-ring";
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

// One tile per skill: the score on a ring, where it stands and, underneath,
// what the market offers for it. A claim gets a dashed tile with the way to
// verify it. Tiles grow to fill each row, so no row ends with a hole.
export function SkillsMarket({ rows }: { rows: SkillRow[] }) {
  return (
    <ul className="flex flex-wrap gap-3">
      {rows.map((row) => (
        <li key={row.skill} className="min-w-0 flex-1 basis-64">
          {row.score == null ? (
            <div className="flex h-full flex-col rounded-2xl border border-dashed border-border p-4">
              <div className="flex items-center gap-4">
                <ScoreRing value={null} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold tracking-tight">{row.skill}</p>
                  <p className="text-sm text-pretty text-muted-foreground">
                    A claim on your profile, not verified yet
                  </p>
                </div>
              </div>
              <Link
                href={`/jobs?q=${encodeURIComponent(row.skill)}`}
                className="tap-target mt-3 inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Find a role that tests it
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          ) : (
            <div className="flex h-full flex-col rounded-2xl border border-border p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft">
              <div className="flex items-center gap-4">
                <ScoreRing value={row.score} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold tracking-tight">
                    <span className="truncate">{row.skill}</span>
                    {row.ai && <AiTag />}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{row.standing}</p>
                </div>
              </div>
              <p className="mt-3 inline-flex w-fit max-w-full items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                <TrendingUp
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span className="truncate">
                  {row.openings
                    ? `${row.openings} open ${row.openings === 1 ? "role" : "roles"} · median ₹${row.medianLakhs}L`
                    : "No open role needs it right now"}
                </span>
              </p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
