import { ArrowRight, ChevronDown, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { ChallengeResultSkeleton } from "@/features/challenges/components/challenge-result-skeleton";
import { LeaveFullscreen } from "@/features/challenges/proctor/leave-fullscreen";
import { proctorStrikeLimit } from "@/features/challenges/proctoring";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { retryEvaluation } from "@/features/challenges/actions";
import { DefenseSummary } from "@/features/challenges/components/defense-summary";
import { EvaluationSummary } from "@/features/challenges/components/evaluation-summary";
import { PendingButton } from "@/features/challenges/components/pending-button";
import { getChallenge, getSubmission } from "@/features/challenges/queries";

export const metadata: Metadata = {
  title: "Challenge result",
  robots: { index: false },
};

type ResultPageProps = PageProps<"/challenges/[id]/result">;

const card = "rounded-3xl border border-border bg-card p-6 shadow-soft";

async function ChallengeResult({
  params,
  searchParams,
}: Pick<ResultPageProps, "params" | "searchParams">) {
  await connection();
  const { retry } = await searchParams;
  const account = await requireRole("seeker");
  const challenge = await getChallenge((await params).id);
  if (!challenge) notFound();

  const submission = await getSubmission(challenge.id, account.id);
  if (!submission) redirect(`/jobs/${challenge.job.slug}/challenges`);
  if (submission.status === "started" || submission.status === "defending")
    redirect(`/challenges/${challenge.id}`);
  const live = challenge.liveForUserId !== null;
  const aiAllowed = challenge.mode === "ai_allowed";

  return (
    <div className="mx-auto w-full max-w-[86rem] space-y-8 py-4 sm:py-6">
      <LeaveFullscreen />
      <div>
        <Badge className="h-auto min-h-7 px-3 py-1 font-semibold whitespace-normal">
          {challenge.job.company.name} · {challenge.job.title} · {challenge.skill}
        </Badge>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          {challenge.title}
        </h1>
        {(live || aiAllowed) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {live && <Badge className="h-7 px-3">Live round</Badge>}
            {aiAllowed && <Badge className="h-7 px-3">AI allowed</Badge>}
          </div>
        )}
        {live && (
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
            {challenge.job.company.name} sees this result beside your application. It does
            not change your portfolio.
          </p>
        )}
        {submission.proctoring?.endedForLeaving && (
          <p className="mt-4 flex max-w-2xl gap-2.5 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Your test ended early because you left it {proctorStrikeLimit} times. Your
            code was graded as it stood so you can see the feedback, but the attempt ranks
            at zero, and {challenge.job.company.name} can see why it ended.
          </p>
        )}
      </div>

      {submission.status === "evaluated" &&
      submission.score != null &&
      submission.breakdown ? (
        <EvaluationSummary
          score={submission.score}
          codeScore={submission.codeScore}
          authorship={submission.authorship}
          aiAllowed={aiAllowed}
          endedEarly={submission.proctoring?.endedForLeaving ?? false}
          feedback={submission.feedback ?? ""}
          breakdown={submission.breakdown}
        />
      ) : submission.status === "evaluated" ? (
        // Scored without a grading breakdown: the clock ran out before
        // anything beyond the starter code was written.
        <div className={card}>
          <p className="text-3xl font-bold tracking-tight tabular-nums">
            0<span className="text-base font-normal text-muted-foreground">/100</span>
          </p>
          <p className="mt-3 text-lg font-bold tracking-tight">
            Time ran out before you changed anything.
          </p>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            When the {challenge.timeLimitMinutes}-minute clock ended, the editor still
            held only the starter code, so there was nothing to grade. The attempt counts
            as taken.
          </p>
        </div>
      ) : submission.code ? (
        <div className={card}>
          <p className="text-lg font-bold tracking-tight">
            {retry === "limit"
              ? "That was today's last grading request."
              : retry === "busy"
                ? "The grader is still busy."
                : "Grading did not complete."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {retry === "limit"
              ? "Your answer is safe. Grading requests reset after 24 hours, so try again tomorrow."
              : retry === "busy"
                ? "Your answer is safe. Give it a minute, then try again."
                : "Your answer is saved. The grader was unavailable for a moment, so run it again."}
          </p>
          <form action={retryEvaluation} className="mt-5">
            <input type="hidden" name="challengeId" value={challenge.id} />
            <PendingButton pendingText="Grading… this takes up to a minute">
              Grade again
            </PendingButton>
          </form>
        </div>
      ) : (
        <div className={card}>
          <p className="text-lg font-bold tracking-tight">
            This attempt was closed without a submission.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Each challenge allows one attempt.
          </p>
        </div>
      )}

      {submission.status === "evaluated" && submission.defense && (
        <div className={card}>
          <DefenseSummary defense={submission.defense} />
        </div>
      )}

      {submission.code && (
        <details className="group rounded-3xl border border-border bg-card shadow-soft">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            Your submission
            <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <pre className="overflow-auto border-t border-border p-5 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
            {submission.code}
          </pre>
        </details>
      )}

      <div className="flex flex-wrap gap-3">
        <Button asChild className="h-11 px-5 text-sm">
          <Link href={`/jobs/${challenge.job.slug}/challenges`}>
            More challenges for this role
            <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
        {account.handle && (
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href={`/u/${account.handle}`}>View your portfolio</Link>
          </Button>
        )}
      </div>
    </div>
  );
}

export default function ResultPage({ params, searchParams }: ResultPageProps) {
  return (
    <Suspense fallback={<ChallengeResultSkeleton />}>
      <ChallengeResult params={params} searchParams={searchParams} />
    </Suspense>
  );
}
