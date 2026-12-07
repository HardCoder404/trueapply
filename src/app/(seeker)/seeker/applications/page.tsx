import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveRefresh } from "@/features/applications/components/live-refresh";
import { stageLabels } from "@/features/applications/components/stage-badge";
import { StageProgress } from "@/features/applications/components/stage-progress";
import {
  listSeekerApplications,
  seekerApplicationsVersion,
} from "@/features/applications/queries";
import { requireRole } from "@/features/auth/queries";
import { startChallenge } from "@/features/challenges/actions";
import { submissionHref } from "@/features/challenges/components/challenge-card";
import { CompanyLogo } from "@/features/companies/components/company-logo";
import { recruiterResponseWindowDays, type ApplicationStage } from "@/lib/constants";
import { daysSince, formatDate, formatSalaryRange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ApplicationsSkeleton } from "@/features/applications/components/applications-skeleton";

export const metadata: Metadata = {
  title: "Your applications",
  robots: { index: false },
};

const views = [
  { key: "all", label: "All" },
  { key: "active", label: "In progress" },
  { key: "interviewing", label: "Interviewing" },
  { key: "offers", label: "Offers" },
  { key: "closed", label: "Not selected" },
] as const;
type View = (typeof views)[number]["key"];

function inView(view: View, stage: ApplicationStage) {
  if (view === "active")
    return stage !== "rejected" && stage !== "offered" && stage !== "hired";
  if (view === "interviewing") return stage === "shortlisted" || stage === "interview";
  if (view === "offers") return stage === "offered" || stage === "hired";
  if (view === "closed") return stage === "rejected";
  return true;
}

type Row = Awaited<ReturnType<typeof listSeekerApplications>>[number];

async function Applications({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  await connection();
  const account = await requireRole("seeker");
  const [rows, version, { view: asked }] = await Promise.all([
    listSeekerApplications(account.id),
    seekerApplicationsVersion(account.id),
    searchParams,
  ]);
  const view: View = views.some((item) => item.key === asked) ? (asked as View) : "all";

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

  const shown = rows.filter((row) => inView(view, row.status));

  return (
    <div className="space-y-4">
      <LiveRefresh version={version} />

      <nav aria-label="Filter applications" className="-mx-1 overflow-x-auto px-1">
        <ul className="flex w-max gap-2">
          {views.map((item) => {
            const count = rows.filter((row) => inView(item.key, row.status)).length;
            const current = item.key === view;
            return (
              <li key={item.key}>
                <Link
                  href={item.key === "all" ? "?" : `?view=${item.key}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
                    current
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "tabular-nums",
                      current ? "text-background/70" : "text-muted-foreground/70",
                    )}
                  >
                    {count}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div
          aria-hidden
          className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_7rem_4.5rem_7rem_7rem] gap-6 border-b border-border bg-muted/40 px-6 py-3 text-xs font-semibold text-muted-foreground lg:grid"
        >
          <span>Role</span>
          <span className="text-center">Stage</span>
          <span className="text-center">Salary</span>
          <span className="text-center">Score</span>
          <span className="text-center">Applied on</span>
          <span className="text-center">Job post</span>
        </div>

        {shown.length ? (
          <ul className="divide-y divide-border">
            {shown.map((application) => (
              <ApplicationRow key={application.id} application={application} />
            ))}
          </ul>
        ) : (
          <p className="px-6 py-12 text-center text-sm text-muted-foreground">
            Nothing here right now.{" "}
            <Link
              href="?"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Show all {rows.length}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

function ApplicationRow({ application }: { application: Row }) {
  const waiting = daysSince(application.stageChangedAt);
  const open = !["rejected", "offered", "hired"].includes(application.status);
  const slow = open && waiting >= recruiterResponseWindowDays;
  const { job } = application;
  // The company's latest word on this application, if they gave one.
  const latest = [...application.events].reverse().find((event) => event.reason);

  return (
    <li>
      <div className="grid grid-cols-2 items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_7rem_4.5rem_7rem_7rem] lg:gap-6">
        <div className="col-span-2 flex min-w-0 items-center gap-3.5 lg:col-span-1">
          <CompanyLogo company={job.company} className="rounded-full" />
          <div className="min-w-0">
            <p className="font-semibold lg:truncate">{job.title}</p>
            <p className="text-sm text-muted-foreground lg:truncate">
              {job.company.name} · {job.remote ? "Remote" : job.location}
            </p>
          </div>
        </div>

        <StageProgress
          stage={application.status}
          events={application.events}
          className="col-span-2 lg:col-span-1"
        />

        <Cell label="Salary">
          <span className="font-medium whitespace-nowrap">
            {formatSalaryRange(job.salaryMin, job.salaryMax)}
          </span>
        </Cell>

        <Cell label="Score">
          <span className="font-semibold tabular-nums">
            {application.skillScore ?? "—"}
          </span>
          <span className="text-xs text-muted-foreground">/100</span>
        </Cell>

        <Cell label="Applied on">
          <span className="font-medium whitespace-nowrap">
            {formatDate(application.appliedAt)}
          </span>
          {slow && (
            <span className="block text-xs text-warning-foreground">
              No reply in {waiting} days
            </span>
          )}
        </Cell>

        <Button
          asChild
          variant="outline"
          className="h-9 px-4 text-sm lg:justify-self-center"
        >
          <Link href={`/jobs/${job.slug}`}>View role</Link>
        </Button>
      </div>

      {latest && (
        <p className="flex flex-col gap-0.5 border-t border-dashed border-border bg-muted/30 px-5 py-2.5 text-sm sm:flex-row sm:gap-2 sm:px-6">
          <span className="shrink-0 font-medium">
            {stageLabels[latest.toStage]} · {formatDate(latest.createdAt)}
          </span>
          <span className="min-w-0 text-muted-foreground">
            &ldquo;{latest.reason}&rdquo;
          </span>
        </p>
      )}

      {application.liveRound && application.liveChallenge && (
        <LiveRoundBar application={application} />
      )}
    </li>
  );
}

// A value with its column name shown on phones, where there is no header row.
function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 text-sm lg:text-center">
      <p className="text-xs text-muted-foreground lg:hidden">{label}</p>
      <p>{children}</p>
    </div>
  );
}

function LiveRoundBar({ application }: { application: Row }) {
  const round = application.liveRound!;
  const challenge = application.liveChallenge!;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-accent/50 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <p className="font-semibold">
          {application.job.company.name} asked for a live round
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {round.status === "evaluated"
            ? `Scored ${round.score ?? "—"} out of 100. They see it beside your application, and your portfolio stays as it is.`
            : round.status === "failed"
              ? "This round was closed without a score."
              : `One new task, ${challenge.timeLimitMinutes} minutes, one sitting. Start when you are ready, usually while you are on a call with them.`}
        </p>
      </div>
      {round.status === "requested" ? (
        <form action={startChallenge}>
          <input type="hidden" name="challengeId" value={round.challengeId} />
          <Button type="submit" className="h-11 px-5 text-sm">
            Start the live round
          </Button>
        </form>
      ) : (
        <Button asChild variant="outline" className="h-11 px-5 text-sm">
          <Link href={submissionHref(round.challengeId, round.status)}>
            {round.status === "evaluated" || round.status === "failed"
              ? "See the result"
              : "Continue"}
          </Link>
        </Button>
      )}
    </div>
  );
}

export default function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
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
      <Suspense fallback={<ApplicationsSkeleton />}>
        <Applications searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
