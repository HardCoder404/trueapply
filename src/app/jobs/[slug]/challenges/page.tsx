import { auth } from "@clerk/nextjs/server";
import {
  ChevronRight,
  ClipboardX,
  MessagesSquare,
  RotateCcw,
  Save,
  ShieldCheck,
  Timer,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { StageBadge } from "@/features/applications/components/stage-badge";
import { getApplication, jobSkillScore } from "@/features/applications/queries";
import { getCurrentUser } from "@/features/auth/queries";
import { ChallengeCard } from "@/features/challenges/components/challenge-card";
import { JobChallengesSkeleton } from "@/features/challenges/components/job-challenges-skeleton";
import { minutesLeft } from "@/features/challenges/expiry";
import { submissionsForJob } from "@/features/challenges/queries";
import { getOpenJobBySlug } from "@/features/jobs/queries";

export const metadata: Metadata = {
  title: "Challenges",
  robots: { index: false },
};

type ChallengesPageProps = PageProps<"/jobs/[slug]/challenges">;

const panel =
  "rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]";
const note = `${panel} p-8 text-center text-sm text-muted-foreground`;

// What a candidate should know before pressing Start.
const rules = [
  {
    icon: Timer,
    title: "The clock starts at Start",
    body: "It runs on real time, so closing the page does not pause it.",
  },
  {
    icon: Save,
    title: "Nothing is lost",
    body: "Your code saves every 30 seconds. At 0:00 whatever you have is submitted for you.",
  },
  {
    icon: ClipboardX,
    title: "Paste is off",
    body: "Type your own answer. Paste attempts are shown to the company.",
  },
  {
    icon: ShieldCheck,
    title: "Full screen, camera on",
    body: "Tests run in full screen with your camera on. Leaving three times ends the test. AI-allowed tasks are the exception.",
  },
  {
    icon: MessagesSquare,
    title: "Then explain it",
    body: "After grading you answer three short questions about your own code.",
  },
  {
    icon: RotateCcw,
    title: "One attempt each",
    body: "Read the task fully before you start writing.",
  },
];

async function JobChallenges({ params }: Pick<ChallengesPageProps, "params">) {
  await connection();
  const { slug } = await params;
  const job = await getOpenJobBySlug(slug);
  if (!job) notFound();

  const { isAuthenticated, redirectToSignIn } = await auth();
  if (!isAuthenticated)
    return redirectToSignIn({ returnBackUrl: `/jobs/${slug}/challenges` });

  const account = await getCurrentUser();
  if (!account) redirect("/onboarding");

  if (account.role !== "seeker") {
    return (
      <p className={note}>
        Challenges are for job seekers. You are signed in as a recruiter.
      </p>
    );
  }

  const [{ challenges, byChallenge }, application, progress] = await Promise.all([
    submissionsForJob(job.id, account.id),
    getApplication(job.id, account.id),
    jobSkillScore(job.id, account.id),
  ]);
  const done = progress.required - progress.remaining;
  const percent = progress.required ? Math.round((done / progress.required) * 100) : 0;
  const totalMinutes = challenges.reduce((sum, c) => sum + c.timeLimitMinutes, 0);

  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <li className="shrink-0">
            <Link href="/jobs" className="hover:text-foreground">
              Jobs
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <li className="min-w-0 truncate">
            <Link href={`/jobs/${job.slug}`} className="hover:text-foreground">
              {job.title}
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <li aria-current="page" className="shrink-0 text-foreground">
            Challenges
          </li>
        </ol>
      </nav>

      <div className="mt-6">
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Challenges for {job.title}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          {challenges.length} short work samples from {job.company.name}, about{" "}
          {totalMinutes} minutes in all. Each is graded the moment you submit, and you
          apply once every one is done.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        {challenges.length ? (
          <div className="grid gap-4">
            {challenges.map((challenge, index) => {
              const submission = byChallenge.get(challenge.id);
              return (
                <ChallengeCard
                  key={challenge.id}
                  index={index}
                  challenge={challenge}
                  company={job.company.name}
                  submission={submission}
                  minutesLeft={
                    submission?.status === "started"
                      ? minutesLeft(submission, challenge)
                      : null
                  }
                />
              );
            })}
          </div>
        ) : (
          <p className={note}>
            The company has not generated challenges for this role yet. Check back soon.
          </p>
        )}

        <aside className="space-y-4 lg:sticky lg:top-24">
          <section className={panel}>
            <h2 className="text-sm font-semibold">Your progress</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
              {done}
              <span className="text-base font-normal text-muted-foreground">
                {" "}
                of {progress.required} graded
              </span>
            </p>
            <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${percent}%` }}
              />
            </div>
            {application ? (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <StageBadge stage={application.status} />
                  Applied with a score of {application.skillScore ?? "—"}.
                </div>
                <Button asChild variant="outline" className="mt-4 h-10 w-full text-sm">
                  <Link href="/seeker/applications">Track your application</Link>
                </Button>
              </>
            ) : progress.complete ? (
              <>
                <p className="mt-3 text-sm text-muted-foreground">
                  Every challenge is done. Your score: {progress.score}/100.
                </p>
                <Button asChild className="mt-4 h-10 w-full text-sm">
                  <Link href={`/jobs/${job.slug}/apply`}>Apply with your score</Link>
                </Button>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Finish all {progress.required} to apply.
              </p>
            )}
          </section>

          <section className={panel}>
            <h2 className="text-sm font-semibold">Before you start</h2>
            <ul className="mt-3 space-y-3 text-sm leading-relaxed text-foreground/80">
              {rules.map((rule) => (
                <li key={rule.title} className="flex gap-3">
                  <rule.icon
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <span>
                    <span className="font-medium text-foreground">{rule.title}.</span>{" "}
                    {rule.body}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}

export default function ChallengesPage({ params }: ChallengesPageProps) {
  return (
    <Suspense fallback={<JobChallengesSkeleton />}>
      <JobChallenges params={params} />
    </Suspense>
  );
}
