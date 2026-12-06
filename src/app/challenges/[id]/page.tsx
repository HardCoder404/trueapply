import {
  ArrowLeft,
  Check,
  ClipboardX,
  Clock,
  Code2,
  Gauge,
  Lock,
  MessagesSquare,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import type { Defense } from "@/db/schema";
import { requireRole } from "@/features/auth/queries";
import { finalizeDefense } from "@/features/challenges/actions";
import {
  defenseEndsAt,
  defenseExpired,
  defenseMinutesPerQuestion,
  defenseQuestionCount,
  verifiedScore,
} from "@/features/challenges/authorship";
import { ChallengeBriefView } from "@/features/challenges/components/challenge-brief";
import { ChallengeTimer } from "@/features/challenges/components/challenge-timer";
import {
  attemptDeadline,
  attemptOverdue,
  closeAttempt,
} from "@/features/challenges/expiry";
import { CodeView } from "@/features/challenges/components/code-view";
import { DefenseForm } from "@/features/challenges/components/defense-form";
import { NoCopy } from "@/features/challenges/components/no-copy";
import { ProctorGuard } from "@/features/challenges/proctor/proctor-guard";
import { proctored } from "@/features/challenges/proctoring";
import { PendingButton } from "@/features/challenges/components/pending-button";
import { PrepareDefenseButton } from "@/features/challenges/components/prepare-defense-button";
import { SubmissionForm } from "@/features/challenges/components/submission-form";
import { TakeChallengeSkeleton } from "@/features/challenges/components/take-challenge-skeleton";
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

  const workspace = (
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
          <NoCopy enabled={!aiAllowed}>
            <ChallengeBriefView
              brief={challenge.brief}
              description={challenge.description}
              rubric={challenge.rubric}
            />
          </NoCopy>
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

  if (!proctored(challenge)) return workspace;
  return (
    <ProctorGuard
      challengeId={challenge.id}
      title={challenge.title}
      backHref={`/jobs/${challenge.job.slug}/challenges`}
      initialStrikes={submission.proctoring?.strikes ?? 0}
    >
      {workspace}
    </ProctorGuard>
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

  const steps = [
    { label: "Challenge", state: "done" },
    { label: "Explain your code", state: "now" },
    { label: "Result", state: "next" },
  ] as const;

  return (
    // The same workspace as the challenge: the code on the left, the round
    // on the right, and no page scroll on a laptop.
    <NoCopy className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:h-[calc(100dvh-6rem-1px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex min-h-0 flex-col gap-4">
        <CodeView
          code={submission.code ?? ""}
          language={challenge.language}
          aside={
            <span className="shrink-0 rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-xs whitespace-nowrap text-white/70 tabular-nums">
              Code score{" "}
              <span className="font-semibold text-white">
                {submission.codeScore ?? 0}
              </span>
              /100
            </span>
          }
        />

        <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] sm:p-6">
          <h2 className="text-sm font-semibold">The task you answered</h2>
          <div className="mt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1">
            <ChallengeBriefView
              brief={challenge.brief}
              description={challenge.description}
              rubric={challenge.rubric}
            />
          </div>
        </section>
      </div>

      <section className="order-first flex min-h-0 flex-col rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] lg:order-none">
        <header className="border-b border-border p-5 sm:p-6">
          <Link
            href={`/jobs/${challenge.job.slug}/challenges`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            {challenge.job.company.name} · {challenge.job.title}
          </Link>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                Explain your code
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{challenge.title}</p>
            </div>
            {open && (
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-semibold text-accent-foreground">
                <Clock className="size-4" aria-hidden />
                <ChallengeTimer endsAt={endsAt.toISOString()} />
                <span className="font-normal">left</span>
              </span>
            )}
          </div>
          <ol className="mt-5 flex items-center gap-2 text-xs font-medium">
            {steps.map((step, index) => (
              <li key={step.label} className="flex min-w-0 items-center gap-2">
                {index > 0 && <span aria-hidden className="h-px w-4 bg-border sm:w-8" />}
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full text-[11px]",
                    step.state === "done" && "bg-emerald-50 text-emerald-700",
                    step.state === "now" && "bg-primary text-primary-foreground",
                    step.state === "next" && "bg-secondary text-muted-foreground",
                  )}
                >
                  {step.state === "done" ? (
                    <Check className="size-3" aria-hidden />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "truncate",
                    step.state === "now"
                      ? "text-foreground"
                      : "hidden text-muted-foreground sm:inline",
                  )}
                  aria-current={step.state === "now" ? "step" : undefined}
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ol>
        </header>

        <div className="space-y-6 p-5 sm:p-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {pending && (
            <PendingRound
              challengeId={challenge.id}
              codeScore={submission.codeScore ?? 0}
              timeUp={defense.deferred === "time_up"}
            />
          )}

          {waiting && (
            <div className="rounded-xl bg-secondary/60 p-5">
              <p className="text-base font-semibold">Your answers are saved.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                The checker was unavailable for a moment, so run it again to get your
                verified score.
              </p>
              <form action={finalizeDefense} className="mt-4">
                <input type="hidden" name="challengeId" value={challenge.id} />
                <PendingButton pendingText="Checking…">Finish grading</PendingButton>
              </form>
            </div>
          )}

          {expired && (
            <div className="rounded-xl bg-secondary/60 p-5">
              <p className="text-base font-semibold">Time is up for this round.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your code score stands, but without an explanation the verified score is
                scaled down.
              </p>
              <form action={finalizeDefense} className="mt-4">
                <input type="hidden" name="challengeId" value={challenge.id} />
                <PendingButton pendingText="Working it out…">
                  See your result
                </PendingButton>
              </form>
            </div>
          )}

          {open && (
            <>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {defense.questions.length} questions, {total} minutes. Answer in your own
                words; two or three sentences each is plenty. At 0:00 what you have typed
                is sent.
              </p>
              <DefenseForm
                challengeId={challenge.id}
                questions={defense.questions.map((item) => item.question)}
                endsAt={endsAt.toISOString()}
              />
            </>
          )}
        </div>
      </section>
    </NoCopy>
  );
}

const roundRules = [
  {
    icon: MessagesSquare,
    tint: "bg-sky-50 text-sky-700",
    title: "About your own code",
    body: "Why a line is there, what breaks without it, what happens on an input.",
  },
  {
    icon: Clock,
    tint: "bg-amber-50 text-amber-700",
    title: `${defenseMinutesPerQuestion} minutes a question`,
    body: "One clock for the round. At 0:00 whatever you typed is sent.",
  },
  {
    icon: ClipboardX,
    tint: "bg-rose-50 text-rose-700",
    title: "Your words only",
    body: "Pasting is off and leaving the tab is recorded.",
  },
  {
    icon: Code2,
    tint: "bg-emerald-50 text-emerald-700",
    title: "Your code stays open",
    body: "Read it as you answer. Plain, short answers are fine.",
  },
];

// The round before its questions exist: what is coming, the rules, and
// what the answers do to the score.
function PendingRound({
  challengeId,
  codeScore,
  timeUp,
}: {
  challengeId: string;
  codeScore: number;
  timeUp: boolean;
}) {
  const minutes = defenseQuestionCount * defenseMinutesPerQuestion;
  const floor = verifiedScore(codeScore, 0);

  return (
    <div className="flex flex-col gap-5 lg:flex-1">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-50 via-violet-50 to-fuchsia-50 p-5 ring-1 ring-violet-100 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-violet-700 uppercase">
              {timeUp ? "Time ran out · graded as it stood" : "Graded · one step left"}
            </p>
            <p className="mt-2 text-lg font-semibold tracking-tight text-balance">
              Show that you know what your code does.
            </p>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-foreground/70">
              {timeUp
                ? "Take a breath first. The clock below starts only when your questions appear."
                : "The question writer was busy at grading time. The clock below starts only when your questions appear."}
            </p>
            <PrepareDefenseButton challengeId={challengeId} />
          </div>
          <div
            className="relative grid size-28 shrink-0 place-items-center self-center rounded-full bg-white/70 shadow-[inset_0_0_0_6px_rgb(139_92_246/0.15)]"
            aria-label={`${minutes} minute clock, not started`}
          >
            <span className="text-center">
              <span className="block text-2xl font-semibold tabular-nums">
                {minutes}:00
              </span>
              <span className="text-[11px] font-medium text-muted-foreground">
                not started
              </span>
            </span>
          </div>
        </div>
      </div>

      <section aria-label="Your questions">
        <h2 className="text-sm font-semibold">Your {defenseQuestionCount} questions</h2>
        <ol className="mt-3 grid grid-cols-3 gap-3">
          {Array.from({ length: defenseQuestionCount }, (_, index) => (
            <li
              key={index}
              className="rounded-xl border border-dashed border-border bg-secondary/40 p-3.5"
            >
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Q{index + 1}</span>
                <Lock className="size-3.5 text-muted-foreground" aria-hidden />
              </div>
              <div className="mt-3 space-y-1.5" aria-hidden>
                <span className="block h-1.5 w-full rounded-full bg-border" />
                <span className="block h-1.5 w-3/4 rounded-full bg-border" />
              </div>
              <p className="mt-3 text-[11px] text-muted-foreground">
                ~{defenseMinutesPerQuestion} min
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="How this round works">
        <h2 className="text-sm font-semibold">How this round works</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {roundRules.map((rule) => (
            <li
              key={rule.title}
              className="flex gap-3 rounded-xl border border-border p-3.5"
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg",
                  rule.tint,
                )}
              >
                <rule.icon className="size-4" aria-hidden />
              </span>
              <span className="text-sm leading-snug text-foreground/75">
                <span className="block font-semibold text-foreground">{rule.title}</span>
                {rule.body}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl bg-secondary/60 p-4 lg:mt-auto">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Gauge className="size-4 text-muted-foreground" aria-hidden />
          What it does to your score
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
          {[
            { label: "Code score", value: codeScore },
            { label: "Clear answers", value: codeScore },
            { label: "No answers", value: floor },
          ].map((item) => (
            <div key={item.label} className="rounded-lg bg-card px-2 py-2.5">
              <p className="text-xl font-semibold tabular-nums">{item.value}</p>
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          A clear explanation keeps your whole code score. A weak or missing one scales it
          down, to as little as 30% of it.
        </p>
      </section>
    </div>
  );
}

export default function TakeChallengePage({ params }: TakeChallengePageProps) {
  return (
    <Suspense fallback={<TakeChallengeSkeleton />}>
      <TakeChallenge params={params} />
    </Suspense>
  );
}
