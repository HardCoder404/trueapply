import { UserRound } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { AiTag } from "@/features/challenges/components/ai-tag";
import { experienceLevelLabels } from "@/lib/constants";

import type { TalentRow } from "../queries";

export function CandidateCard({
  candidate,
  reference,
  jobId,
}: {
  candidate: TalentRow;
  // The candidate's sealed reference for this company (see talent/ref).
  reference: string;
  jobId?: string;
}) {
  const invited = candidate.inviteStatuses.length > 0;
  const href = `/recruiter/talent/${reference}${jobId ? `?job=${jobId}` : ""}`;

  return (
    <article className="gradient-ring relative flex h-full flex-col gap-4 rounded-3xl bg-card p-5 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"
          >
            <UserRound className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-bold tracking-tight">
              <Link href={href} className="after:absolute after:inset-0">
                {candidate.label}
              </Link>
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {[
                candidate.level && experienceLevelLabels[candidate.level],
                candidate.location,
                candidate.preferredRoles.length
                  ? `wants ${candidate.preferredRoles.slice(0, 2).join(", ")}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <span className="block text-2xl font-bold tracking-tight tabular-nums">
            <span className="text-gradient-hero">{candidate.average}</span>
          </span>
          <span className="block text-[11px] font-medium text-muted-foreground">
            avg verified
          </span>
        </div>
      </div>

      <ul className="flex flex-wrap gap-1.5">
        {candidate.verified.slice(0, 6).map((skill) => (
          <li key={skill.skill}>
            <Badge className="gap-1.5">
              {skill.skill}
              {skill.mode === "ai_allowed" && <AiTag />}
              <span className="tabular-nums opacity-70">{skill.score}</span>
            </Badge>
          </li>
        ))}
        {candidate.claimed.slice(0, 4).map((skill) => (
          <li key={skill}>
            <Badge variant="outline" className="font-normal text-muted-foreground">
              {skill}
            </Badge>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex h-6 items-center rounded-full bg-secondary px-2.5 font-medium tabular-nums">
          {candidate.graded} challenge{candidate.graded === 1 ? "" : "s"} graded
        </span>
        {invited && <Badge variant="warning">Invited</Badge>}
      </div>
    </article>
  );
}
