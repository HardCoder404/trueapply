import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ChevronDown } from "lucide-react";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LiveRefresh } from "@/features/applications/components/live-refresh";
import { StageProgress } from "@/features/applications/components/stage-progress";
import { Timeline } from "@/features/applications/components/timeline";
import {
  listSeekerApplications,
  seekerApplicationsVersion,
} from "@/features/applications/queries";
import { requireRole } from "@/features/auth/queries";
import { startChallenge } from "@/features/challenges/actions";
import { submissionHref } from "@/features/challenges/components/challenge-card";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { recruiterResponseWindowDays, type ApplicationStage } from "@/lib/constants";
import { daysSince, formatDate, formatSalaryRange } from "@/lib/format";
import { cn } from "@/lib/utils";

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
  if (view === "active") return stage !== "rejected" && stage !== "offered";
  if (view === "interviewing") return stage === "shortlisted" || stage === "interview";
  if (view === "offers") return stage === "offered";
  if (view === "closed") return stage === "rejected";
  return true;
}

function updatedLabel(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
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
          className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_4.5rem_7.5rem_7.5rem_1rem] gap-6 border-b border-border bg-muted/40 px-6 py-3 text-xs font-semibold text-muted-foreground lg:grid"
        >
          <span>Role</span>
          <span>Stage</span>
          <span>Score</span>
          <span>Last update</span>
          <span>Job post</span>
          <span />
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
  const open = application.status !== "rejected" && application.status !== "offered";
  const slow = open && waiting >= recruiterResponseWindowDays;
  const { job } = application;
  const lastReason = [...application.events]
    .reverse()
    .find((event) => event.reason)?.reason;

  return (
    <li>
      <details className="group">
        <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 transition-colors hover:bg-muted/40 sm:px-6 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_4.5rem_7.5rem_7.5rem_1rem] lg:gap-6 [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 items-center gap-3.5">
            <CompanyMark name={job.company.name} />
            <div className="min-w-0">
              <p className="line-clamp-2 font-semibold lg:truncate">{job.title}</p>
              <p className="text-sm text-muted-foreground lg:truncate">
                {job.company.name} · {job.remote ? "Remote" : job.location}
              </p>
            </div>
          </div>

          <ChevronDown
            aria-hidden
            className="size-4 justify-self-end text-muted-foreground transition-transform group-open:rotate-180 lg:order-last"
          />

          <StageProgress
            stage={application.status}
            events={application.events}
            className="col-span-2 lg:col-span-1"
          />

          <p className="text-sm lg:text-base">
            <span className="text-muted-foreground lg:hidden">Score </span>
            <span className="font-semibold tabular-nums">
              {application.skillScore ?? "—"}
            </span>
            <span className="text-xs text-muted-foreground">/100</span>
          </p>

          <p className="text-right text-sm lg:text-left">
            <span className={cn("font-medium", slow && "text-warning-foreground")}>
              {updatedLabel(waiting)}
            </span>
            {slow && (
              <span className="block text-xs text-warning-foreground">
                Slow to respond
              </span>
            )}
          </p>

          <Button
            asChild
            variant="outline"
            className="col-span-2 h-9 px-4 text-sm lg:col-span-1"
          >
            <Link href={`/jobs/${job.slug}`}>View role</Link>
          </Button>
        </summary>

        <div className="space-y-5 border-t border-border bg-muted/30 px-5 py-5 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Applied</dt>
              <dd className="font-medium">{formatDate(application.appliedAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Salary</dt>
              <dd className="font-medium">
                {formatSalaryRange(job.salaryMin, job.salaryMax)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Location</dt>
              <dd className="font-medium">{job.remote ? "Remote" : job.location}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Job post</dt>
              <dd className="font-medium">
                {job.status === "open" ? "Still open" : "Closed"}
              </dd>
            </div>
          </dl>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold text-muted-foreground">History</p>
            <Timeline events={application.events} />
            {slow ? (
              <p className="mt-4 text-xs leading-relaxed text-warning-foreground">
                No update for {waiting} days, past the {recruiterResponseWindowDays}-day
                window. {job.company.name} is marked as a slow responder.
              </p>
            ) : (
              !lastReason &&
              open && (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  When {job.company.name} moves your application, the stage and their
                  reason show up here.
                </p>
              )
            )}
          </div>
        </div>
      </details>

      {application.liveRound && application.liveChallenge && (
        <LiveRoundBar application={application} />
      )}
    </li>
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
      <Suspense fallback={<DashboardSkeleton />}>
        <Applications searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
