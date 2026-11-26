import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { startChallenge } from "../actions";
import type { Challenge, Submission } from "../types";

export const submissionStatusCopy = {
  started: "In progress",
  submitted: "Grading",
  defending: "Defence round",
  evaluated: "Scored",
  failed: "Closed",
} as const;

// Started and defending attempts continue on the challenge page; the rest
// have a result.
export function submissionHref(
  challengeId: string,
  status: keyof typeof submissionStatusCopy,
) {
  return status === "started" || status === "defending"
    ? `/challenges/${challengeId}`
    : `/challenges/${challengeId}/result`;
}

export function ChallengeCard({
  challenge,
  submission,
}: {
  challenge: Challenge;
  submission?: Submission;
}) {
  return (
    <article className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {challenge.liveForUserId && <Badge>Live round</Badge>}
          {challenge.mode === "ai_allowed" && <Badge>AI allowed</Badge>}
          <Badge variant="secondary">{challenge.skill}</Badge>
          <Badge variant="secondary" className="capitalize">
            {challenge.difficulty}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            {challenge.timeLimitMinutes} min
          </Badge>
          {challenge.language && <Badge variant="secondary">{challenge.language}</Badge>}
        </div>
        <h2 className="text-lg font-bold tracking-tight">{challenge.title}</h2>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {challenge.description}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        {submission?.status === "evaluated" && (
          <span className="text-2xl font-bold tracking-tight tabular-nums">
            {submission.score}
            <span className="text-sm font-normal text-muted-foreground"> / 100</span>
          </span>
        )}
        {submission ? (
          <Button
            asChild
            variant={
              submission.status === "started" || submission.status === "defending"
                ? "default"
                : "outline"
            }
            className="h-11 px-5 text-sm"
          >
            <a href={submissionHref(challenge.id, submission.status)}>
              {submission.status === "started"
                ? "Continue"
                : submissionStatusCopy[submission.status]}
            </a>
          </Button>
        ) : (
          <form action={startChallenge}>
            <input type="hidden" name="challengeId" value={challenge.id} />
            <Button type="submit" className="h-11 px-5 text-sm">
              Start
            </Button>
          </form>
        )}
      </div>
    </article>
  );
}
