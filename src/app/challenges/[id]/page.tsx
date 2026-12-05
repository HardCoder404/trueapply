import { ArrowLeft, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Defense } from "@/db/schema";
import { requireRole } from "@/features/auth/queries";
import { finalizeDefense } from "@/features/challenges/actions";
import {
  defenseEndsAt,
  defenseExpired,
  defenseMinutesPerQuestion,
} from "@/features/challenges/authorship";
import { ChallengeBriefView } from "@/features/challenges/components/challenge-brief";
import { ChallengeTimer } from "@/features/challenges/components/challenge-timer";
import {
  attemptDeadline,
  attemptOverdue,
  closeAttempt,
} from "@/features/challenges/expiry";
import { DefenseForm } from "@/features/challenges/components/defense-form";
import { PrepareDefenseButton } from "@/features/challenges/components/prepare-defense-button";
import { SubmissionForm } from "@/features/challenges/components/submission-form";
import { getChallenge, getSubmission, lastSnapshot } from "@/features/challenges/queries";
import { sqlSetup } from "@/features/challenges/runner/sql-setup";
import { cn } from "@/lib/utils";

const difficultyTone: Record<string, string> = {
  easy: "bg-emerald-50 text-emerald-700",
  medium: "bg-amber-50 text-amber-700",
  hard: "bg-rose-50 text-rose-700",
};

type LoadedChallenge = NonNullable<Awaited<ReturnType<typeof getChallenge>>>;
type LoadedSubmission = NonNullable<Awaited<ReturnType<typeof getSubmission>>>;

const card = "rounded-3xl border border-border bg-card p-6 shadow-soft";

export const metadata: Metadata = {
  title: "Challenge",
  robots: { index: false },
};

type TakeChallengePageProps = PageProps<"/challenges/[id]">;

async function TakeChallenge({ params }: Pick<TakeChallengePageProps, "params">) {
  await connection();
  const account = await requireRole("seeker");
  const challenge = await getChallenge((await params).id);
  if (!challenge) notFound();

  const submission = await getSubmission(challenge.id, account.id);
  if (!submission) redirect(`/jobs/${challenge.job.slug}/challenges`);
  if (submission.status === "defending" && submission.defense) {
    return (
      <DefenseRound
        challenge={challenge}
        submission={submission}
        defense={submission.defense}
      />
    );
  }
  if (submission.status !== "started") redirect(`/challenges/${challenge.id}/result`);

  const endsAt = attemptDeadline(submission, challenge);
  // The clock ran out while the page was closed: grade what was saved.
  if (attemptOverdue(submission, challenge)) {
    await closeAttempt(submission, challenge, null);
    redirect(`/challenges/${challenge.id}`);
  }
  // A reload or a crashed tab picks up from the last autosave, not the
  // starter code.
  const draft = await lastSnapshot(submission.id);
  const live = challenge.liveForUserId !== null;
  const aiAllowed = challenge.mode === "ai_allowed";

  return (
    // On a laptop the workspace fills the window below the header and the
    // page itself does not scroll: the brief scrolls on the left, the editor
    // and console fill the right.
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:h-[calc(100dvh-6rem-1px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <article className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] lg:flex lg:min-h-0 lg:flex-col">
        <header className="border-b border-border p-5 sm:p-6">
          <Link
            href={`/jobs/${challenge.job.slug}/challenges`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            {challenge.job.company.name} · {challenge.job.title}
          </Link>
          <h1 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">
            {challenge.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {live && <Badge className="h-6 px-2.5">Live round</Badge>}
            {aiAllowed && <Badge className="h-6 px-2.5">AI allowed</Badge>}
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
          </div>
        </header>

        <div className="space-y-6 p-5 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {live && (
            <p className="rounded-xl bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
              {challenge.job.company.name} asked for this live round. It was written for
              this round, runs {challenge.timeLimitMinutes} minutes in one sitting, and
              the result goes to this company only.
            </p>
          )}
          {aiAllowed && (
            <p className="rounded-xl bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
              AI tools are allowed on this one and pasting is on. You are graded on what
              you catch and fix, and you still explain your answer afterwards in your own
              words.
            </p>
          )}
          <ChallengeBriefView
            brief={challenge.brief}
            description={challenge.description}
            rubric={challenge.rubric}
          />
        </div>
      </article>

      <SubmissionForm
        challengeId={challenge.id}
        language={challenge.language}
        starterCode={challenge.starterCode ?? ""}
        initialCode={draft?.code ?? challenge.starterCode ?? ""}
        restored={draft !== null && draft.code !== (challenge.starterCode ?? "")}
        allowPaste={aiAllowed}
        endsAt={new Date(endsAt).toISOString()}
        sqlSetup={challenge.language === "sql" ? sqlSetup(challenge) : null}
      />
    </div>
  );
}

// The code is graded. Before the score counts, the candidate explains it.
function DefenseRound({
  challenge,
  submission,
  defense,
}: {
  challenge: LoadedChallenge;
  submission: LoadedSubmission;
  defense: Defense;
}) {
  const total = defense.questions.length * defenseMinutesPerQuestion;
  const endsAt = new Date(defenseEndsAt(defense.askedAt, defense.questions.length));
  // The round opened without questions because the writer was busy.
  const pending = defense.questions.length === 0;
  const waiting = defense.answeredAt !== null;
  const expired = !waiting && defenseExpired(defense);
  const open = !pending && !waiting && !expired;

  return (
    <div className="mx-auto w-full max-w-[86rem] space-y-8 py-4 sm:py-6">
      <div>
        <Badge
          asChild
          className="h-auto min-h-7 px-3 py-1 font-semibold whitespace-normal"
        >
          <Link href={`/jobs/${challenge.job.slug}`}>
            {challenge.job.company.name} · {challenge.job.title}
          </Link>
        </Badge>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          Explain your code
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="h-7 px-3">
            {challenge.title}
          </Badge>
          <Badge variant="secondary" className="h-7 px-3 tabular-nums">
            Code score {submission.codeScore}
          </Badge>
          {open && (
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-semibold text-accent-foreground">
              <Clock className="size-3.5" />
              Time left <ChallengeTimer endsAt={endsAt.toISOString()} />
            </span>
          )}
        </div>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-pretty">
          {pending
            ? "Your code is graded. Before that score counts, you answer a few questions about it in your own words, against the clock."
            : `Your code is graded. Before that score counts, answer ${defense.questions.length} questions about it in your own words, within ${total} minutes.`}{" "}
          Pasting is off and leaving the tab is recorded. Nobody expects polish, only
          evidence that you know what your own code does.
        </p>
      </div>

      {pending && (
        <div className={card}>
          <p className="text-lg font-bold tracking-tight">
            {defense.deferred === "time_up"
              ? "Time ran out, so your work was graded as it stood."
              : "Your questions are not ready yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {defense.deferred === "time_up"
              ? "Take a breath first. Get your questions when you are ready to answer; their clock starts only once they appear."
              : "The question writer was busy when your code was graded. Fetch them when you are ready. The clock starts only once they appear."}
          </p>
          <PrepareDefenseButton challengeId={challenge.id} />
        </div>
      )}

      {waiting && (
        <div className={card}>
          <p className="text-lg font-bold tracking-tight">Your answers are saved.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The checker was unavailable for a moment, so run it again to get your verified
            score.
          </p>
          <form action={finalizeDefense} className="mt-5">
            <input type="hidden" name="challengeId" value={challenge.id} />
            <Button type="submit" className="h-11 px-5 text-sm">
              Finish grading
            </Button>
          </form>
        </div>
      )}

      {expired && (
        <div className={card}>
          <p className="text-lg font-bold tracking-tight">Time is up for this round.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Your code score stands, but without a defence the verified score is scaled
            down.
          </p>
          <form action={finalizeDefense} className="mt-5">
            <input type="hidden" name="challengeId" value={challenge.id} />
            <Button type="submit" className="h-11 px-5 text-sm">
              See your result
            </Button>
          </form>
        </div>
      )}

      {open && (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <section className="order-last min-w-0 lg:order-none">
            <Badge asChild className="h-7 px-3 font-semibold">
              <h2>Your submission</h2>
            </Badge>
            <pre className="mt-3 max-h-[36rem] overflow-auto rounded-3xl border border-border bg-card p-5 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
              {submission.code}
            </pre>
          </section>
          <DefenseForm
            challengeId={challenge.id}
            questions={defense.questions.map((item) => item.question)}
            endsAt={endsAt.toISOString()}
          />
        </div>
      )}
    </div>
  );
}

export default function TakeChallengePage({ params }: TakeChallengePageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <TakeChallenge params={params} />
    </Suspense>
  );
}
