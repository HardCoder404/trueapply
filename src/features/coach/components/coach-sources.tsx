import { Briefcase, ShieldCheck } from "lucide-react";
import Link from "next/link";

export type SkillReading = { skill: string; score: number };

// What the coach reads before it answers, so its advice can be checked.
export function CoachSources({
  skills,
  openRoles,
}: {
  skills: SkillReading[];
  openRoles: number;
}) {
  return (
    <section
      aria-labelledby="coach-reads"
      className="space-y-3 border-t border-border p-4 text-sm"
    >
      <h2 id="coach-reads" className="text-xs font-semibold text-muted-foreground">
        What the coach reads
      </h2>
      <p className="flex items-center gap-2">
        <Briefcase className="size-4 text-muted-foreground" aria-hidden />
        <span>
          <span className="font-semibold tabular-nums">{openRoles}</span> open roles
        </span>
      </p>
      <div className="flex items-start gap-2">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
        {skills.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {skills.slice(0, 5).map((s) => (
              <li
                key={s.skill}
                className="inline-flex h-6 items-center gap-1 rounded-full bg-card px-2 text-xs ring-1 ring-border"
              >
                {s.skill}
                <span className="font-semibold tabular-nums">{s.score}</span>
              </li>
            ))}
            {skills.length > 5 && (
              <li className="inline-flex h-6 items-center text-xs text-muted-foreground">
                +{skills.length - 5} more
              </li>
            )}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            No verified skills yet.{" "}
            <Link href="/jobs" className="font-medium text-primary hover:underline">
              Take a challenge
            </Link>{" "}
            and the coach can compare you with the market.
          </p>
        )}
      </div>
    </section>
  );
}
