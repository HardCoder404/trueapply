import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveRefresh } from "@/features/applications/components/live-refresh";
import { StageBadge } from "@/features/applications/components/stage-badge";
import { Timeline } from "@/features/applications/components/timeline";
import {
  listSeekerApplications,
  seekerApplicationsVersion,
} from "@/features/applications/queries";
import { requireRole } from "@/features/auth/queries";
import { startChallenge } from "@/features/challenges/actions";
import { submissionHref } from "@/features/challenges/components/challenge-card";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { recruiterResponseWindowDays } from "@/lib/constants";
import { daysSince, formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Your applications",
  robots: { index: false },
};

async function Applications() {
  await connection();
  const account = await requireRole("seeker");
  const [rows, version] = await Promise.all([
    listSeekerApplications(account.id),
    seekerApplicationsVersion(account.id),
  ]);

  if (!rows.length) {
    return (
      <div className="gradient-ring rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <p className="text-xl font-bold tracking-tight">No applications yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Take a role&apos;s challenges, then apply with the score.
        </p>
        <Button asChild className="mt-6 h-11 px-5 text-sm">
          <Link href="/jobs">Browse open roles</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <LiveRefresh version={version} />
      <ul className="space-y-4">
        {rows.map((application) => {
          const waiting = daysSince(application.stageChangedAt);
          const open =
            application.status !== "rejected" && application.status !== "offered";
          return (
            <li
              key={application.id}
              className="rounded-3xl border border-border bg-card shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
                <div className="flex min-w-0 items-center gap-4">
                  <CompanyMark name={application.job.company.name} />
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold tracking-tight">
                      <Link
                        href={`/jobs/${application.job.slug}`}
                        className="tap-target transition-colors hover:text-primary"
                      >
                        {application.job.title}
                      </Link>
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {application.job.company.name} · applied{" "}
                      {formatDate(application.appliedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {application.skillScore != null && (
                    <Badge variant="secondary" className="tabular-nums">
                      Score {application.skillScore}
                    </Badge>
                  )}
                  <StageBadge stage={application.status} />
                </div>
              </div>

              {application.liveRound && application.liveChallenge && (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-accent/50 p-5 sm:px-6">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {application.job.company.name} asked for a live round
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {application.liveRound.status === "evaluated"
                        ? `Scored ${application.liveRound.score ?? "—"} out of 100. They see it beside your application, and your portfolio stays as it is.`
                        : application.liveRound.status === "failed"
                          ? "This round was closed without a score."
                          : `One new task, ${application.liveChallenge.timeLimitMinutes} minutes, one sitting. Start when you are ready, usually while you are on a call with them.`}
                    </p>
                  </div>
                  {application.liveRound.status === "requested" ? (
                    <form action={startChallenge}>
                      <input
                        type="hidden"
                        name="challengeId"
                        value={application.liveRound.challengeId}
                      />
                      <Button type="submit" className="h-11 px-5 text-sm">
                        Start the live round
                      </Button>
                    </form>
                  ) : (
                    <Button asChild variant="outline" className="h-11 px-5 text-sm">
                      <Link
                        href={submissionHref(
                          application.liveRound.challengeId,
                          application.liveRound.status,
                        )}
                      >
                        {application.liveRound.status === "evaluated" ||
                        application.liveRound.status === "failed"
                          ? "See the result"
                          : "Continue"}
                      </Link>
                    </Button>
                  )}
                </div>
              )}

              <div className="grid gap-5 border-t border-border p-5 sm:grid-cols-[auto_1fr] sm:gap-8 sm:p-6">
                <div className="sm:w-44">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {open ? "Since last update" : "Closed after"}
                  </p>
                  <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                    {waiting}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      day{waiting === 1 ? "" : "s"}
                    </span>
                  </p>
                  {open && waiting >= recruiterResponseWindowDays && (
                    <p className="mt-2 text-xs leading-relaxed text-warning-foreground">
                      Past the {recruiterResponseWindowDays}-day window. This company is
                      marked as a slow responder.
                    </p>
                  )}
                </div>
                <Timeline events={application.events} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="space-y-8">
      <div>
        <Badge className="h-7 px-3 font-semibold">Applications</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Where each one <span className="text-gradient-hero">stands</span>.
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Updates land here live, with the reason the company gave. No black holes.
        </p>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Applications />
      </Suspense>
    </div>
  );
}
