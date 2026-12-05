import { CircleCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { runnable } from "../runner";
import { challengeLanguageLabels, type ChallengeLanguage } from "../schemas";
import type { Challenge, Submission } from "../types";
import { StartDialog } from "./start-dialog";

export const submissionStatusCopy = {
  started: "In progress",
  submitted: "Grading",
  defending: "Explain your code",
  evaluated: "Scored",
  failed: "Grading failed",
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

const difficultyTone: Record<string, string> = {
  easy: "bg-emerald-50 text-emerald-700",
  medium: "bg-amber-50 text-amber-700",
  hard: "bg-rose-50 text-rose-700",
};

// Where an attempt stands, in words, and the one thing to do next.
function next(
  challenge: Challenge,
  submission: Submission | undefined,
  minutesLeft: number | null,
) {
  if (!submission)
    return {
      note: null,
      label: `Start · ${challenge.timeLimitMinutes} min`,
      primary: true,
    };
  switch (submission.status) {
    case "started":
      return minutesLeft && minutesLeft > 0
        ? {
            note: `In progress · ${minutesLeft} min left`,
            label: "Continue",
            primary: true,
          }
        : {
            note: "Time ran out · your last save gets graded",
            label: "Open",
            primary: true,
          };
    case "submitted":
      return { note: "Grading your answer", label: "View", primary: false };
    case "defending":
      return {
        note: "Code graded · explain it to lock the score",
        label: "Explain your code",
        primary: true,
      };
    case "evaluated":
      return { note: null, label: "See result", primary: false };
    case "failed":
      return { note: "The grader was busy", label: "Retry grading", primary: true };
  }
}

export function ChallengeCard({
  challenge,
  submission,
  index,
  minutesLeft,
  company,
}: {
  challenge: Challenge;
  company: string;
  submission?: Submission;
  index: number;
  // Minutes left on a started attempt, worked out on the server.
  minutesLeft: number | null;
}) {
  const step = next(challenge, submission, minutesLeft);
  const done = submission?.status === "evaluated";

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <div className="flex min-w-0 flex-1 gap-4">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums",
            done ? "bg-emerald-50 text-emerald-700" : "bg-secondary text-foreground/70",
          )}
        >
          {done ? <CircleCheck className="size-5" aria-label="Done" /> : index + 1}
        </span>
        <div className="min-w-0 space-y-2">
          <h2 className="text-base font-semibold tracking-tight">{challenge.title}</h2>
          <div className="flex flex-wrap gap-1.5">
            {challenge.liveForUserId && <Badge className="h-6 px-2.5">Live round</Badge>}
            {challenge.mode === "ai_allowed" && (
              <Badge className="h-6 px-2.5">AI allowed</Badge>
            )}
            <Badge variant="secondary" className="h-6 px-2.5">
              {challenge.skill}
            </Badge>
            <Badge
              variant="secondary"
              className={cn(
                "h-6 px-2.5 capitalize",
                difficultyTone[challenge.difficulty],
              )}
            >
              {challenge.difficulty}
            </Badge>
            <Badge variant="secondary" className="h-6 px-2.5 tabular-nums">
              {challenge.timeLimitMinutes} min
            </Badge>
            {challenge.language &&
              challenge.language.toLowerCase() !== challenge.skill.toLowerCase() && (
                <Badge variant="secondary" className="h-6 px-2.5">
                  {challengeLanguageLabels[challenge.language as ChallengeLanguage] ??
                    challenge.language}
                </Badge>
              )}
          </div>
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {challenge.description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2 sm:items-end sm:text-right">
        {done && (
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {submission.score}
            <span className="text-sm font-normal text-muted-foreground">/100</span>
          </p>
        )}
        {step.note && <p className="text-xs text-muted-foreground">{step.note}</p>}
        {submission ? (
          <Button
            asChild
            variant={step.primary ? "default" : "outline"}
            className="h-10 px-5 text-sm"
          >
            <a href={submissionHref(challenge.id, submission.status)}>{step.label}</a>
          </Button>
        ) : (
          <StartDialog
            challengeId={challenge.id}
            title={challenge.title}
            minutes={challenge.timeLimitMinutes}
            language={
              challenge.language
                ? (challengeLanguageLabels[challenge.language as ChallengeLanguage] ??
                  challenge.language)
                : null
            }
            runnable={runnable(challenge.language)}
            aiAllowed={challenge.mode === "ai_allowed"}
            live={challenge.liveForUserId !== null}
            company={company}
          />
        )}
      </div>
    </article>
  );
}
