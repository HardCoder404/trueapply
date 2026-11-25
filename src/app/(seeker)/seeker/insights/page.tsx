import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { BarList } from "@/components/charts/bar-list";
import { LineChart } from "@/components/charts/line-chart";
import { Stat } from "@/components/charts/stat";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Button } from "@/components/ui/button";
import { seekerInsights } from "@/features/analytics/queries";
import { requireRole } from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Insights",
  robots: { index: false },
};

async function Insights() {
  await connection();
  const account = await requireRole("seeker");
  const data = await seekerInsights(account.id);
  const { applications } = data;

  if (!data.percentiles.length && !applications.total) {
    return (
      <div className="rounded-2xl border border-border p-10 text-center">
        <p className="font-medium">Nothing to measure yet.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Take one graded challenge and this page fills with your standing, your progress
          and what the market pays for your skills.
        </p>
        <Button asChild className="mt-6 h-11 px-5 text-sm">
          <Link href="/jobs">Find a role to try</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="apps-heading">
        <h2
          id="apps-heading"
          className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
        >
          Applications
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Sent" value={applications.total} />
          <Stat
            label="Got a response"
            value={
              applications.responseRate == null ? "—" : `${applications.responseRate}%`
            }
            hint={
              applications.medianResponseHours == null
                ? "No responses yet"
                : `median ${applications.medianResponseHours < 48 ? `${applications.medianResponseHours} h` : `${Math.round(applications.medianResponseHours / 24)} d`} to first reply`
            }
          />
          <Stat
            label="Reached shortlist or later"
            value={
              applications.advanceRate == null ? "—" : `${applications.advanceRate}%`
            }
          />
          <Stat label="Offers" value={applications.offers} />
        </div>
      </section>

      {data.percentiles.length > 0 && (
        <section aria-labelledby="standing-heading">
          <h2
            id="standing-heading"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Where you stand
          </h2>
          <ul className="mt-4 grid gap-px overflow-hidden rounded-2xl bg-border sm:grid-cols-2 lg:grid-cols-3">
            {data.percentiles.map((p) => (
              <li key={p.skill} className="bg-background p-5">
                <p className="font-medium">{p.skill}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                  top {p.topPercent}%
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.score}/100 ·{" "}
                  {p.peers === 1
                    ? "only you so far"
                    : `among ${p.peers} verified candidates`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.history.length > 0 && (
        <section aria-labelledby="progress-heading">
          <h2
            id="progress-heading"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Progress per skill
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {data.history.map((row) => (
              <div
                key={row.skill}
                className="rounded-3xl border border-border bg-card p-5 shadow-soft"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-medium">{row.skill}</p>
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    {row.points.length} graded
                  </p>
                </div>
                <div className="mt-4">
                  <LineChart title={`${row.skill} score over time`} points={row.points} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Every graded attempt, oldest to newest. Your portfolio keeps the best score.
          </p>
        </section>
      )}

      {data.demand.length > 0 && (
        <section aria-labelledby="demand-heading">
          <h2
            id="demand-heading"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Market demand for your verified skills
          </h2>
          <div className="mt-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <BarList
              rows={data.demand.map((d) => ({
                label: d.skill,
                value: d.openings,
                detail: `median ₹${d.medianLakhs}L`,
              }))}
              unit={data.demand.some((d) => d.openings !== 1) ? " roles" : " role"}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Open roles on TrueApply asking for each skill, with the median of their salary
            bands. Ask the coach what to learn next.
          </p>
        </section>
      )}
    </div>
  );
}

export default function InsightsPage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Insights
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Your numbers, in context.
        </h1>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Insights />
      </Suspense>
    </div>
  );
}
