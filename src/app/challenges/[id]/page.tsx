import { Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { abandonChallenge } from "@/features/challenges/actions";
import { ChallengeTimer } from "@/features/challenges/components/challenge-timer";
import { SubmissionForm } from "@/features/challenges/components/submission-form";
import { getChallenge, getSubmission } from "@/features/challenges/queries";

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
  if (submission.status !== "started") redirect(`/challenges/${challenge.id}/result`);

  const endsAt = new Date(
    submission.startedAt.getTime() + challenge.timeLimitMinutes * 60_000,
  );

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
        starterCode={challenge.starterCode}
      />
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
