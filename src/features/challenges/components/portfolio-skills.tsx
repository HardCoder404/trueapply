import { ShieldCheck } from "lucide-react";

import { formatDate } from "@/lib/format";

import type { SkillScore } from "../types";
import { AiTag } from "./ai-tag";

// Sixty is where a score counts as proven, the same line the insights page
// and companies' "likely to pass" filter draw.
const proven = 60;

function tone(score: number) {
  if (score >= 80) return "var(--chart-step-5)";
  if (score >= proven) return "var(--chart-step-4)";
  if (score >= 40) return "var(--chart-step-2)";
  return "var(--chart-step-1)";
}

function Bar({ score }: { score: number }) {
  return (
    <div className="h-2 rounded-full bg-chart-grid">
      {score > 0 && (
        <span
          className="block h-full rounded-full"
          style={{ width: `max(0.5rem, ${score}%)`, background: tone(score) }}
        />
      )}
    </div>
  );
}

// A portfolio's skills in three plain groups, so a visitor never mistakes one
// kind for another: scores graded at 60 or more, graded attempts still below
// that, and skills the person lists without a graded score.
export function PortfolioSkills({
  scores,
  claimed,
}: {
  scores: SkillScore[];
  claimed: string[];
}) {
  const graded = new Set(scores.map((s) => s.skill.toLowerCase()));
  const strong = scores.filter((s) => s.score >= proven);
  const working = scores.filter((s) => s.score < proven);
  const listed = claimed.filter((skill) => !graded.has(skill.toLowerCase()));

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-glow">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="skills-heading" className="text-lg font-bold tracking-tight">
            Skills
          </h2>
          <p className="text-xs text-muted-foreground">
            Scored by graded work samples, out of 100
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <p className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Proven
            <span className="font-medium tracking-normal normal-case">
              {proven} or more
            </span>
          </p>
          {strong.length ? (
            <ul className="mt-3 space-y-3.5">
              {strong.map((s) => (
                <li key={s.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                      <span className="truncate">{s.skill}</span>
                      {s.mode === "ai_allowed" && <AiTag />}
                    </span>
                    <span className="shrink-0 text-lg font-bold tabular-nums">
                      {s.score}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <Bar score={s.score} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Verified {formatDate(s.verifiedAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              No skill has reached {proven} yet.
            </p>
          )}
        </div>

        {working.length > 0 && (
          <div className="border-t border-border pt-4">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Still working on
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              {working.map((s) => (
                <li key={s.id} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1">
                      <span className="truncate">{s.skill}</span>
                      {s.mode === "ai_allowed" && <AiTag />}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{s.score}</span>
                  </div>
                  <div className="mt-1">
                    <Bar score={s.score} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {listed.length > 0 && (
          <div className="border-t border-border pt-4">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Also lists
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {listed.map((skill) => (
                <li
                  key={skill}
                  className="inline-flex h-7 items-center rounded-full border border-dashed border-border px-3 text-sm text-muted-foreground"
                >
                  {skill}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              Named by the person, not graded yet.
            </p>
          </div>
        )}
      </div>

      {scores.some((s) => s.mode === "ai_allowed") && (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Scores tagged AI were earned with AI tools allowed and grade review and
          judgment.
        </p>
      )}
    </section>
  );
}
