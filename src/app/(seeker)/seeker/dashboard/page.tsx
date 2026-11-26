import { ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/features/applications/components/stage-badge";
import { listSeekerApplications } from "@/features/applications/queries";
import { ProfileCompletion } from "@/features/auth/components/profile-completion";
import { seekerCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import { submissionStatusCopy } from "@/features/challenges/components/challenge-card";
import { SkillScoreList } from "@/features/challenges/components/skill-score-list";
import { listUserSkillScores, listUserSubmissions } from "@/features/challenges/queries";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { countPendingInvites } from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const label = "h-7 px-3 font-semibold";
const list =
  "mt-4 divide-y divide-border rounded-3xl border border-border bg-card shadow-soft";

async function SeekerDashboard() {
  await connection();
  const account = await requireRole("seeker");
  const profile = account.seekerProfile;
  const completion = seekerCompletion(profile);
  const firstName = account.name.split(" ")[0];
  const [scores, recent, applications, pendingInvites] = await Promise.all([
    listUserSkillScores(account.id),
    listUserSubmissions(account.id, 5),
    listSeekerApplications(account.id),
    countPendingInvites(account.id),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <Badge className={label}>Welcome back</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Hi, <span className="text-gradient-hero">{firstName}</span>.
        </h1>
        {profile?.headline && (
          <p className="mt-2 text-lg text-muted-foreground">{profile.headline}</p>
        )}
        {pendingInvites > 0 && (
          <Link
            href="/seeker/invites"
            className="mt-4 inline-flex min-h-11 items-center gap-2 highlight-pill px-5 text-sm font-semibold"
          >
            <Sparkles className="size-4" />
            {pendingInvites} interview invitation{pendingInvites === 1 ? "" : "s"} waiting
            for your answer
            <ArrowRight className="size-4" />
          </Link>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/jobs">Browse open roles</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href="/seeker/coach">Ask the coach</Link>
          </Button>
          <Button asChild variant="ghost" className="h-11 px-4 text-sm">
            <Link href="/seeker/insights">Insights</Link>
          </Button>
          {account.handle && (
            <Button asChild variant="outline" className="h-11 px-5 text-sm">
              <Link href={`/u/${account.handle}`}>Public portfolio</Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <ProfileCompletion completion={completion} />

        <section
          aria-labelledby="skills-heading"
          className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <Badge asChild className={label}>
              <h2 id="skills-heading">Skills</h2>
            </Badge>
            {profile?.experienceLevel && (
              <Badge variant="secondary">
                {experienceLevelLabels[profile.experienceLevel]}
              </Badge>
            )}
          </div>
          <div className="mt-5">
            <SkillScoreList scores={scores} claimed={profile?.skills ?? []} />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Filled badges are verified by graded challenges. Outlined ones are still
            claims.
          </p>
        </section>
      </div>

      {applications.length > 0 && (
        <section aria-labelledby="applications-heading">
          <div className="flex items-center justify-between gap-4">
            <Badge asChild className={label}>
              <h2 id="applications-heading">Applications</h2>
            </Badge>
            <Link
              href="/seeker/applications"
              className="tap-target text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Track all
            </Link>
          </div>
          <ul className={list}>
            {applications.slice(0, 4).map((application) => (
              <li key={application.id} className="flex items-center gap-4 p-4 sm:px-5">
                <CompanyMark
                  name={application.job.company.name}
                  className="size-10 text-base"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold tracking-tight">
                    {application.job.title}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {application.job.company.name}
                  </p>
                </div>
                <StageBadge stage={application.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent-heading">
          <Badge asChild className={label}>
            <h2 id="recent-heading">Recent challenges</h2>
          </Badge>
          <ul className={list}>
            {recent.map((submission) => (
              <li
                key={submission.id}
                className="flex items-center justify-between gap-4 p-4 sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold tracking-tight">
                    <Link
                      href={
                        submission.status === "started"
                          ? `/challenges/${submission.challengeId}`
                          : `/challenges/${submission.challengeId}/result`
                      }
                      className="tap-target transition-colors hover:text-primary"
                    >
                      {submission.challenge.title}
                    </Link>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {submission.challenge.job.title} · {submission.challenge.skill}
                  </p>
                </div>
                {submission.status === "evaluated" ? (
                  <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                    {submission.score}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / 100
                    </span>
                  </span>
                ) : (
                  <Badge variant={submission.status === "failed" ? "outline" : "warning"}>
                    {submissionStatusCopy[submission.status]}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function SeekerDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SeekerDashboard />
    </Suspense>
  );
}
