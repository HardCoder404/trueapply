import { ChartColumn } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { BarList } from "@/components/charts/bar-list";
import { Stat } from "@/components/charts/stat";
import { AnalyticsSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Button } from "@/components/ui/button";
import { recruiterAnalytics } from "@/features/analytics/queries";
import { stageLabels } from "@/features/applications/components/stage-badge";
import { requireRole } from "@/features/auth/queries";
import { RealityBadge } from "@/features/jobs/components/reality-badge";

import { JobStatusBadge } from "../_components/job-status-badge";
import { Eyebrow, PageHeader, SectionHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Analytics",
  robots: { index: false },
};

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
      <div className="rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-soft">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-br from-[#9af0c4] to-[#1fb56f] text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]">
          <ChartColumn className="size-7" strokeWidth={1.75} />
        </span>
        <p className="mt-5 text-lg font-bold tracking-tight">
          Post a role to start measuring.
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Response time, conversion and candidate quality appear here per role.
        </p>
        <Button asChild size="lg" className="mt-7">
          <Link href="/recruiter/jobs/new">Post a role</Link>
        </Button>
      </div>
    );
  }

  const { totals, funnel, invites, perJob } = data;

  return (
    <div className="space-y-10">
      <section aria-labelledby="totals-heading">
        <SectionHeader
          id="totals-heading"
          label={`Across ${totals.roles} role${totals.roles === 1 ? "" : "s"}`}
        />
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
                ? `${totals.hires} hired of ${totals.offers} offer${totals.offers === 1 ? "" : "s"} · ${totals.offerAcceptance}% accepted`
                : "Applying to hired, once someone is hired"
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
        <div className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <Eyebrow as="h2" id="funnel-heading" className="self-start">
            Pipeline conversion
          </Eyebrow>
          {/* The stages spread over the height the table beside them sets. */}
          <div className="mt-5 flex flex-1 flex-col">
            <BarList
              className="flex flex-1 flex-col justify-between gap-3.5 space-y-0"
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
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            How many applicants ever reached each stage. Rejections are not counted as
            progress.
          </p>
        </div>

        <div className="min-w-0 overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4 sm:px-6">
            <Eyebrow as="h2">Per role</Eyebrow>
            <p className="text-sm text-muted-foreground">
              {perJob.filter((job) => job.status === "open").length} open of{" "}
              {perJob.length} · {perJob.reduce((sum, job) => sum + job.applicants, 0)}{" "}
              applicants
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs whitespace-nowrap text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 text-center font-medium">Applicants</th>
                  <th className="px-3 py-3 text-center font-medium">Waiting</th>
                  <th className="px-3 py-3 text-center font-medium">Interviews</th>
                  <th className="px-3 py-3 text-center font-medium">Avg score</th>
                  <th className="px-3 py-3 text-center font-medium">Answered</th>
                  <th className="px-5 py-3 text-center font-medium">Reality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {perJob.map((job) => (
                  <tr key={job.id}>
                    <td className="min-w-48 px-5 py-3">
                      <Link
                        href={`/recruiter/jobs/${job.id}/applicants`}
                        className="tap-target block font-medium underline-offset-4 hover:underline"
                      >
                        {job.title}
                      </Link>
                      <JobStatusBadge status={job.status} className="mt-1.5" />
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {job.applicants}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">{job.waiting}</td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {job.interviews}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {job.meanScore ?? "—"}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">
                      {job.responseRate == null ? "—" : `${job.responseRate}%`}
                    </td>
                    <td className="px-5 py-3 text-center">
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
      <PageHeader
        eyebrow="Analytics"
        title={
          <>
            How your hiring <span className="text-gradient-hero">actually runs</span>.
          </>
        }
        description="Measured from what happened to real applicants, not from what anyone reported."
      />
      <Suspense fallback={<AnalyticsSkeleton />}>
        <Analytics />
      </Suspense>
    </div>
  );
}
