import { ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { ChartEmpty, ChartPanel } from "@/components/charts/chart-panel";
import { ColumnChart } from "@/components/charts/column-chart";
import { DonutChart } from "@/components/charts/donut-chart";
import { SegmentedBar } from "@/components/charts/segmented-bar";
import { StatBand } from "@/components/charts/stat-band";
import { TrendChart } from "@/components/charts/trend-chart";
import { CompletionRing } from "@/components/layout/completion-ring";
import { RecruiterOverviewSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { NextSteps, recruiterSteps } from "@/features/analytics/components/next-steps";
import { stageColors } from "@/features/analytics/overview";
import { recruiterAnalytics, reviewQueue } from "@/features/analytics/queries";
import { CompanyLogo } from "@/features/companies/components/company-logo";
import { stageLabels } from "@/features/applications/components/stage-badge";
import { recruiterCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import { daysSince, formatHours } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const more =
  "tap-target text-sm font-medium text-primary underline-offset-4 hover:underline";

// A secondary action on the dark header.
const onInk =
  "inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold transition-colors hover:bg-white/10";

// Role, then four counts and the average score. Phones keep the role and its
// applicants; the rest joins from the lg breakpoint.
const roleGrid =
  "grid-cols-[minmax(0,1fr)_auto] gap-x-6 lg:grid-cols-[minmax(0,2.2fr)_6rem_5rem_6rem_4rem_minmax(10rem,1.3fr)]";

const statusTone = {
  open: "success",
  draft: "warning",
  closed: "secondary",
  archived: "outline",
} as const;

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const ago = (date: Date) => {
  const days = daysSince(date);
  return days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
};

type QueueRow = {
  id: string;
  jobId: string;
  name: string;
  skillScore: number | null;
  detail: string;
  tag: string;
  late: boolean;
};

// The "Needs you" list: people owed a first answer and offers still out, in
// two even columns so a short list never leaves one side empty.
function QueueList({ rows }: { rows: QueueRow[] }) {
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {rows.map((row) => (
        <li key={row.id} className="min-w-0 lg:odd:last:col-span-2">
          <Link
            href={`/recruiter/jobs/${row.jobId}/applicants`}
            className="flex h-full items-center gap-3 rounded-2xl border border-border px-4 py-3 transition-colors hover:bg-accent/50"
          >
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
            >
              {row.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join("")}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap">
                <span className="text-sm font-semibold sm:truncate">{row.name}</span>
                <span
                  className={
                    row.late
                      ? "shrink-0 rounded-full bg-warning px-2 py-0.5 text-[11px] font-semibold text-warning-foreground"
                      : "shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-muted-foreground"
                  }
                >
                  {row.tag}
                </span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {row.detail}
              </span>
            </span>
            {row.skillScore != null && (
              <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold tabular-nums">
                {row.skillScore}
              </span>
            )}
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function RecruiterDashboard() {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  const completion = recruiterCompletion(company);
  const [data, queue] = company
    ? await Promise.all([recruiterAnalytics(company.id), reviewQueue(company.id)])
    : [null, null];
  const waiting = data?.totals.waiting ?? 0;
  const applicants = data?.totals.applicants ?? 0;
  const name = company?.name ?? account.name;

  // Open roles first, busiest on top.
  const roles = data
    ? [...data.perJob].sort(
        (a, b) =>
          Number(b.status === "open") - Number(a.status === "open") ||
          b.applicants - a.applicants,
      )
    : [];
  const steps = recruiterSteps({ roles, completion });
  const waitingRoles = roles.filter((role) => role.waiting > 0).slice(0, 3);
  const responseRate = data?.totals.responseRate ?? null;

  const facts = [
    `Profile ${completion.percent}% complete`,
    company?.size && `${company.size} people`,
    company?.industry,
    company?.domain,
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <div className="space-y-8">
      <section className="ink-panel grid gap-8 rounded-3xl p-6 *:min-w-0 sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10">
        <div>
          <div className="flex items-center gap-4">
            <CompletionRing
              percent={completion.percent}
              href="/recruiter/company/edit"
              label={`Company profile ${completion.percent}% complete. Edit it`}
            >
              {company ? (
                <CompanyLogo
                  company={company}
                  className="size-12 rounded-full text-lg sm:size-[3.75rem]"
                />
              ) : (
                <span className="text-gradient text-xl font-bold sm:text-2xl">
                  {name.trim().charAt(0).toUpperCase()}
                </span>
              )}
            </CompletionRing>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/60">Welcome back</p>
              <h1 className="flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                <span className="text-gradient">{name}</span>
                {company?.verified && (
                  <VerifiedTick
                    title="Verified domain: the sign-up email is on the company's own domain"
                    className="size-7 sm:size-8"
                  />
                )}
              </h1>
            </div>
          </div>

          <p className="mt-5 text-lg text-white/70">
            Signed in as {account.name}
            {account.jobTitle && <span className="text-white/50"> · {account.jobTitle}</span>}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-white/80">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full bg-white/10 px-3 py-1.5">
                {fact}
              </li>
            ))}
          </ul>
          {company && !company.verified && (
            <p className="mt-4 max-w-md text-xs leading-relaxed text-white/60">
              Sign up with an email on your company domain to earn the verified mark. It
              adds 15 points to every Reality Score.
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm">
              <Link href="/recruiter/jobs/new">Post a role</Link>
            </Button>
            <Link href="/recruiter/jobs" className={onInk}>
              Manage roles
            </Link>
            <Link href="/recruiter/talent" className={onInk}>
              Browse talent
            </Link>
          </div>
        </div>

        <section
          aria-labelledby="pledge-heading"
          className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-6"
        >
          <p className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold">
            <Clock className="size-3.5" aria-hidden />
            Response pledge
          </p>
          <h2 id="pledge-heading" className="mt-4 text-xl font-bold tracking-tight">
            {waiting
              ? `${plural(waiting, "applicant")} waiting for a first response`
              : applicants
                ? "Every applicant has an answer"
                : "No applicants to answer yet"}
          </h2>
          <p className="mt-1 text-sm text-white/60">
            Every applicant hears back within seven days, with a reason. Candidates see
            how well each company keeps that.
          </p>

          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-white/70">Answered so far</span>
              <span className="font-bold tabular-nums">
                {responseRate == null ? "—" : `${responseRate}%`}
              </span>
            </div>
            <div
              aria-hidden
              className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${responseRate ?? 0}%` }}
              />
            </div>
          </div>

          {waitingRoles.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {waitingRoles.map((role) => (
                <li key={role.id} className="min-w-0">
                  <Link
                    href={`/recruiter/jobs/${role.id}/applicants`}
                    className="tap-target inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
                  >
                    <span className="truncate">{role.title}</span>
                    <span className="shrink-0 text-white/60">{role.waiting} waiting</span>
                    <ArrowRight className="size-3.5 shrink-0" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-white/85">
              <li className="rounded-full border border-white/15 px-3 py-2">
                First response: {formatHours(data?.totals.meanResponseHours ?? null)}
              </li>
              <li className="rounded-full border border-white/15 px-3 py-2">
                Pledge: 7 days
              </li>
              <li>
                <Link
                  href="/recruiter/analytics"
                  className="tap-target inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 transition-colors hover:bg-white/10"
                >
                  Analytics
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </li>
            </ul>
          )}
        </section>
      </section>

      <ChartPanel id="steps-heading" title="Next steps">
        <NextSteps steps={steps} />
      </ChartPanel>

      {data && data.totals.roles > 0 ? (
        <>
          <StatBand
            label="Hiring at a glance"
            stats={[
              {
                label: "Open roles",
                value: data.totals.openRoles,
                hint: `of ${data.totals.roles} posted`,
              },
              {
                label: "Applicants",
                value: data.totals.applicants,
                hint: !data.totals.applicants
                  ? "None yet"
                  : waiting
                    ? `${waiting} waiting for a first response`
                    : "Every one has an answer",
              },
              {
                label: "Hires",
                value: data.totals.hires,
                hint: data.totals.hires
                  ? `${Math.round(data.totals.meanHireDays ?? 0)} days to hire on average`
                  : data.totals.offers
                    ? `${plural(data.totals.offers, "offer")} out, none accepted yet`
                    : "Mark someone hired to see time to hire",
              },
              {
                label: "Average skill score",
                value: data.totals.meanScore ?? "—",
                hint: `${plural(data.totals.strongApplicants, "applicant")} at 70 or more`,
              },
            ]}
          />

          {queue && (queue.waiting.length > 0 || queue.offers.length > 0) && (
            <ChartPanel
              id="review-heading"
              title="Needs you"
              note="Applicants still owed a first answer, oldest first since they are closest to the seven-day pledge, then offers waiting on the candidate."
            >
              <QueueList
                rows={[
                  ...queue.waiting.map((row) => ({
                    ...row,
                    tag: daysSince(row.appliedAt) >= 5 ? "Pledge due soon" : "Waiting",
                    detail: `${row.jobTitle} · applied ${ago(row.appliedAt)}`,
                    late: daysSince(row.appliedAt) >= 5,
                  })),
                  ...queue.offers.map((row) => ({
                    ...row,
                    tag: "Offer out",
                    detail: `${row.jobTitle} · offered ${ago(row.stageChangedAt)}`,
                    late: false,
                  })),
                ]}
              />
            </ChartPanel>
          )}

          <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1.55fr_1fr]">
            <ChartPanel
              id="activity-heading"
              title="Last 8 weeks"
              action={
                <Link href="/recruiter/analytics" className={more}>
                  Analytics
                </Link>
              }
              note="Applications received and challenge attempts graded across your roles, in seven-day windows ending today."
            >
              <TrendChart
                title="Applications and graded attempts per week"
                points={data.weekly.map((week) => ({
                  label: week.label,
                  note: week.range,
                }))}
                series={[
                  {
                    name: "Applications",
                    color: "var(--chart-1)",
                    values: data.weekly.map((week) => week.applications),
                  },
                  {
                    name: "Attempts graded",
                    color: "var(--chart-2)",
                    values: data.weekly.map((week) => week.graded),
                  },
                ]}
              />
            </ChartPanel>

            <ChartPanel
              id="pipeline-heading"
              title="Pipeline right now"
              centered
              note={
                data.totals.applicants
                  ? "Where every applicant stands today, across all your roles."
                  : "Applicants appear here by stage once candidates finish a challenge and apply."
              }
            >
              <DonutChart
                title="Applicants by current stage"
                unit={["applicant", "applicants"]}
                segments={data.stages.map(({ stage, count }) => ({
                  label: stageLabels[stage],
                  value: count,
                  color: stageColors[stage],
                }))}
              />
            </ChartPanel>
          </div>

          <div className="space-y-4">
            <ChartPanel
              id="roles-heading"
              title="Your roles"
              action={
                <Link href="/recruiter/jobs" className={more}>
                  All roles
                </Link>
              }
            >
              <div>
                <div
                  aria-hidden
                  className={`${roleGrid} hidden rounded-xl bg-secondary/70 px-3 py-2.5 text-xs font-semibold text-muted-foreground lg:grid`}
                >
                  <span>Role</span>
                  <span className="text-right">Applicants</span>
                  <span className="text-right">Waiting</span>
                  <span className="text-right">Interviews</span>
                  <span className="text-right">Offers</span>
                  <span>Average skill score</span>
                </div>
                <ul className="divide-y divide-border">
                  {roles.slice(0, 6).map((role) => (
                    <li
                      key={role.id}
                      className={`${roleGrid} grid items-center py-3.5 transition-colors first:pt-0 last:pb-0 hover:bg-muted/50 lg:px-3 lg:first:pt-3.5 lg:last:pb-3.5`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <p className="truncate font-semibold tracking-tight">
                          <Link
                            href={`/recruiter/jobs/${role.id}/applicants`}
                            className="tap-target transition-colors hover:text-primary"
                          >
                            {role.title}
                          </Link>
                        </p>
                        <Badge
                          variant={statusTone[role.status]}
                          className="shrink-0 capitalize"
                        >
                          {role.status}
                        </Badge>
                      </div>
                      <span className="text-right text-lg font-bold tracking-tight tabular-nums lg:text-sm lg:font-normal">
                        {role.applicants}
                        <span className="text-sm font-normal text-muted-foreground lg:hidden">
                          {" "}
                          {role.applicants === 1 ? "applicant" : "applicants"}
                        </span>
                      </span>
                      <span
                        className={`hidden text-right text-sm tabular-nums lg:block ${role.waiting ? "font-semibold text-warning-foreground" : ""}`}
                      >
                        {role.waiting}
                      </span>
                      <span className="hidden text-right text-sm tabular-nums lg:block">
                        {role.interviews}
                      </span>
                      <span className="hidden text-right text-sm tabular-nums lg:block">
                        {role.offers}
                      </span>
                      <div className="hidden items-center justify-end gap-3 lg:flex">
                        {role.meanScore == null ? (
                          <span className="flex-1 text-sm text-muted-foreground">
                            No scored applicant yet
                          </span>
                        ) : (
                          <>
                            <span
                              aria-hidden
                              className="h-2 flex-1 overflow-hidden rounded-full bg-chart-1/15"
                            >
                              <span
                                className="block h-full rounded-full bg-chart-1"
                                style={{ width: `${Math.max(2, role.meanScore)}%` }}
                              />
                            </span>
                            <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                              {role.meanScore}
                              <span className="text-sm font-normal text-muted-foreground">
                                {" "}
                                / 100
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </ChartPanel>

            <ChartPanel
              id="work-heading"
              title="Work you received"
              action={
                data.work.graded > 0 && (
                  <span className="text-sm text-muted-foreground">
                    {data.work.graded} graded · average {data.work.meanScore}
                  </span>
                )
              }
              note="Verified scores of the graded attempts on your challenges, how sure the platform is that each candidate wrote and understands the code, and how the people you invited from the talent pool answered."
            >
              <div className="grid gap-8 *:min-w-0 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-10">
                {data.work.graded ? (
                  <ColumnChart
                    title="Attempts by verified score"
                    unit={["attempt", "attempts"]}
                    columns={data.work.distribution}
                  />
                ) : (
                  <ChartEmpty>
                    No graded attempt yet. Share a role&apos;s public page and the scores
                    land here.
                  </ChartEmpty>
                )}
                <div className="space-y-6">
                  <div>
                    <p className="mb-3 text-sm font-medium">Authorship confidence</p>
                    <SegmentedBar
                      title="Attempts by authorship confidence"
                      segments={data.work.authorship}
                    />
                  </div>
                  <div className="border-t border-border pt-5">
                    <p className="mb-3 text-sm font-medium">
                      Invitations from the talent pool
                    </p>
                    <SegmentedBar
                      title="Invitations by answer"
                      segments={[
                        {
                          label: "Accepted",
                          value: data.invites.accepted,
                          color: "var(--chart-step-5)",
                        },
                        {
                          label: "Waiting",
                          value:
                            data.invites.sent -
                            data.invites.accepted -
                            data.invites.declined,
                          color: "var(--chart-step-2)",
                        },
                        {
                          label: "Declined",
                          value: data.invites.declined,
                          color: "var(--chart-muted)",
                        },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </ChartPanel>
          </div>
        </>
      ) : (
        <ChartEmpty>
          Post a role and this page fills with your pipeline, your response time and the
          scores you receive.
        </ChartEmpty>
      )}
    </div>
  );
}

export default function RecruiterDashboardPage() {
  return (
    <Suspense fallback={<RecruiterOverviewSkeleton />}>
      <RecruiterDashboard />
    </Suspense>
  );
}
