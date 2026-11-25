import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { BarList } from "@/components/charts/bar-list";
import { Stat } from "@/components/charts/stat";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Button } from "@/components/ui/button";
import { recruiterAnalytics } from "@/features/analytics/queries";
import { stageLabels } from "@/features/applications/components/stage-badge";
import { requireRole } from "@/features/auth/queries";
import { RealityBadge } from "@/features/jobs/components/reality-badge";

export const metadata: Metadata = {
  title: "Analytics",
  robots: { index: false },
};

const statusLabels = {
  draft: "Draft",
  open: "Open",
  closed: "Closed",
  archived: "Expired",
} as const;

function duration(hoursValue: number | null) {
  if (hoursValue == null) return "—";
  if (hoursValue < 48) return `${Math.round(hoursValue)} h`;
  return `${Math.round(hoursValue / 24)} d`;
}

async function Analytics() {
  await connection();
  const account = await requireRole("recruiter");
  const data = account.company ? await recruiterAnalytics(account.company.id) : null;

  if (!data) {
    return (
      <div className="rounded-xl p-10 text-center ring-1 ring-foreground/10">
        <p className="font-medium">Post a role to start measuring.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Response time, conversion and candidate quality appear here per role.
        </p>
        <Button asChild className="mt-6 h-11 px-5 text-sm">
          <Link href="/recruiter/jobs/new">Post a role</Link>
        </Button>
      </div>
    );
  }

  const { totals, funnel, invites, perJob } = data;

  return (
    <div className="space-y-10">
      <section aria-labelledby="totals-heading">
        <h2
          id="totals-heading"
          className="font-mono text-xs tracking-wide text-muted-foreground uppercase"
        >
          Across {totals.roles} role{totals.roles === 1 ? "" : "s"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Time to first response"
            value={duration(totals.meanResponseHours)}
            hint={
              totals.responseRate == null
                ? "No applicants yet"
                : `${totals.responseRate}% of applicants answered`
            }
          />
          <Stat
            label="Time to hire"
            value={
              totals.meanHireDays == null ? "—" : `${Math.round(totals.meanHireDays)} d`
            }
            hint={
              totals.offers
                ? `${totals.offers} offer${totals.offers === 1 ? "" : "s"} made`
                : "No offers yet"
            }
          />
          <Stat
            label="Candidate quality"
            value={totals.meanScore ?? "—"}
            hint={`${totals.strongApplicants} applicant${totals.strongApplicants === 1 ? "" : "s"} scored 70 or more`}
          />
          <Stat
            label="Invitations accepted"
            value={
              invites.sent
                ? `${Math.round((invites.accepted / invites.sent) * 100)}%`
                : "—"
            }
            hint={`${invites.accepted} of ${invites.sent} sent · ${invites.declined} declined`}
          />
        </div>
      </section>

      <section
        aria-labelledby="funnel-heading"
        className="grid gap-4 lg:grid-cols-[1fr_1.4fr]"
      >
        <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:p-6">
          <h2
            id="funnel-heading"
            className="font-mono text-xs tracking-wide text-muted-foreground uppercase"
          >
            Pipeline conversion
          </h2>
          <div className="mt-5">
            <BarList
              rows={funnel.map((f, i) => ({
                label: stageLabels[f.stage],
                value: f.count,
                detail:
                  i > 0 && funnel[0].count
                    ? `${Math.round((f.count / funnel[0].count) * 100)}%`
                    : undefined,
              }))}
              max={Math.max(1, funnel[0]?.count ?? 1)}
            />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            How many applicants ever reached each stage. Rejections are not counted as
            progress.
          </p>
        </div>

        <div className="min-w-0 rounded-xl ring-1 ring-foreground/10">
          <div className="border-b p-5 sm:p-6">
            <h2 className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
              Per role
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left font-mono text-[11px] text-muted-foreground uppercase">
                  <th className="px-5 py-3 font-normal">Role</th>
                  <th className="px-3 py-3 font-normal">Applicants</th>
                  <th className="px-3 py-3 font-normal">Waiting</th>
                  <th className="px-3 py-3 font-normal">Interviews</th>
                  <th className="px-3 py-3 font-normal">Avg score</th>
                  <th className="px-3 py-3 font-normal">Answered</th>
                  <th className="px-5 py-3 font-normal">Reality</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {perJob.map((job) => (
                  <tr key={job.id}>
                    <td className="max-w-56 px-5 py-3">
                      <Link
                        href={`/recruiter/jobs/${job.id}/applicants`}
                        className="tap-target block truncate underline-offset-4 hover:underline"
                      >
                        {job.title}
                      </Link>
                      <span className="font-mono text-[11px] text-muted-foreground uppercase">
                        {statusLabels[job.status]}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums">{job.applicants}</td>
                    <td className="px-3 py-3 font-mono tabular-nums">{job.waiting}</td>
                    <td className="px-3 py-3 font-mono tabular-nums">{job.interviews}</td>
                    <td className="px-3 py-3 font-mono tabular-nums">
                      {job.meanScore ?? "—"}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums">
                      {job.responseRate == null ? "—" : `${job.responseRate}%`}
                    </td>
                    <td className="px-5 py-3">
                      <RealityBadge score={job.realityScore} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          Analytics
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          How your hiring actually runs.
        </h1>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Analytics />
      </Suspense>
    </div>
  );
}
