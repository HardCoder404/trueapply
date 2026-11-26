import { Clock } from "lucide-react";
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
import { abandonChallenge, finalizeDefense } from "@/features/challenges/actions";
import {
  defenseEndsAt,
  defenseExpired,
  defenseMinutesPerQuestion,
} from "@/features/challenges/authorship";
import { ChallengeTimer } from "@/features/challenges/components/challenge-timer";
import { DefenseForm } from "@/features/challenges/components/defense-form";
import { PrepareDefenseButton } from "@/features/challenges/components/prepare-defense-button";
import { SubmissionForm } from "@/features/challenges/components/submission-form";
import { getChallenge, getSubmission, lastSnapshot } from "@/features/challenges/queries";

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

  const endsAt = new Date(
    submission.startedAt.getTime() + challenge.timeLimitMinutes * 60_000,
  );
  // A reload or a crashed tab picks up from the last autosave, not the
  // starter code.
  const draft = await lastSnapshot(submission.id);
  const live = challenge.liveForUserId !== null;
  const aiAllowed = challenge.mode === "ai_allowed";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <div className="space-y-6">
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
            {challenge.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {live && <Badge className="h-7 px-3">Live round</Badge>}
            {aiAllowed && <Badge className="h-7 px-3">AI allowed</Badge>}
            <Badge variant="secondary" className="h-7 px-3">
              {challenge.skill}
            </Badge>
            <Badge variant="secondary" className="h-7 px-3 capitalize">
              {challenge.difficulty}
            </Badge>
            <Badge variant="secondary" className="h-7 px-3 tabular-nums">
              {challenge.timeLimitMinutes} min
            </Badge>
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-semibold text-accent-foreground">
              <Clock className="size-3.5" />
              Time left <ChallengeTimer endsAt={endsAt.toISOString()} />
            </span>
          </div>
        </div>

        {live && (
          <p className="rounded-2xl bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
            {challenge.job.company.name} asked for this live round. It was written for
            this round, runs {challenge.timeLimitMinutes} minutes in one sitting, and the
            result goes to this company only.
          </p>
        )}
        {aiAllowed && (
          <p className="rounded-2xl bg-accent px-4 py-3 text-sm leading-relaxed text-accent-foreground">
            AI tools are allowed on this one and pasting is on. You are graded on what you
            catch and fix, and you still explain your answer afterwards in your own words.
          </p>
        )}

        <div className="text-[15px] leading-relaxed whitespace-pre-line">
          {challenge.description}
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <Badge asChild className="h-7 px-3 font-semibold">
            <h2>Graded on</h2>
          </Badge>
          <ul className="mt-3 space-y-2 text-sm">
            {challenge.rubric.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span
                  aria-hidden
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-brand"
                />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <form action={abandonChallenge}>
          <input type="hidden" name="challengeId" value={challenge.id} />
          <Button
            type="submit"
            variant="ghost"
            className="h-9 px-3 text-xs text-muted-foreground"
          >
            Give up this attempt
          </Button>
        </form>
      </div>

      <SubmissionForm
        challengeId={challenge.id}
        language={challenge.language}
        initialCode={draft?.code ?? challenge.starterCode ?? ""}
        restored={draft !== null && draft.code !== (challenge.starterCode ?? "")}
        allowPaste={aiAllowed}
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
    <div className="space-y-8">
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
            Your questions are not ready yet.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            The question writer was busy when your code was graded. Fetch them when you
            are ready. The clock starts only once they appear.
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
