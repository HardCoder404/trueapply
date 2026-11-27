import { ArrowRight, TrendingUp } from "lucide-react";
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

const mark = "grid size-10 shrink-0 place-items-center rounded-xl text-sm font-bold";

// One tile per skill: what it scored, where that stands and what the market
// offers for it. Claims get a dashed tile with the way to verify them. Tiles
// grow to fill each row, so no row ends with a hole.
export function SkillsMarket({ rows }: { rows: SkillRow[] }) {
  return (
    <ul className="flex flex-wrap gap-3">
      {rows.map((row) => (
        <li key={row.skill} className="min-w-0 flex-1 basis-72">
          {row.score == null ? (
            <div className="flex h-full flex-col rounded-2xl border border-dashed border-border p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`${mark} border border-dashed border-border text-muted-foreground`}
                >
                  {row.skill.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold tracking-tight">{row.skill}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    A claim on your profile
                  </p>
                </div>
                <p className="shrink-0 text-sm font-medium text-muted-foreground">
                  Not verified yet
                </p>
              </div>
              <div
                aria-hidden
                className="mt-4 h-2 rounded-full border border-dashed border-border"
              />
              <Link
                href={`/jobs?q=${encodeURIComponent(row.skill)}`}
                className="tap-target mt-3 inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Find a role that tests it
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          ) : (
            <div className="flex h-full flex-col rounded-2xl border border-border p-4 transition-shadow hover:shadow-soft">
              <div className="flex items-center gap-3">
                <span className={`${mark} bg-accent text-accent-foreground`}>
                  {row.skill.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-bold tracking-tight">
                    <span className="truncate">{row.skill}</span>
                    {row.ai && <AiTag />}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">{row.standing}</p>
                </div>
                <p className="shrink-0 text-2xl font-bold tracking-tight">
                  {row.score}
                  <span className="text-sm font-normal text-muted-foreground">
                    {" "}
                    / 100
                  </span>
                </p>
              </div>
              <div
                aria-hidden
                className="mt-4 h-2 overflow-hidden rounded-full bg-chart-1/15"
              >
                <div
                  className="h-full rounded-full bg-chart-1"
                  style={{ width: `${Math.max(2, row.score)}%` }}
                />
              </div>
              <p className="mt-3 inline-flex w-fit max-w-full items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                <TrendingUp
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span className="truncate">
                  {row.openings
                    ? `${row.openings} open ${row.openings === 1 ? "role" : "roles"} · median ₹${row.medianLakhs}L`
                    : "No open role asks for it right now"}
                </span>
              </p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
