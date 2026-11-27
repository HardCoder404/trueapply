import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { BarList } from "@/components/charts/bar-list";
import { LineChart } from "@/components/charts/line-chart";
import { Stat } from "@/components/charts/stat";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { standingLabel } from "@/features/analytics/overview";
import { seekerInsights } from "@/features/analytics/queries";
import { requireRole } from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Insights",
  robots: { index: false },
};

const label = "h-7 px-3 font-semibold";

async function Insights() {
  await connection();
  const account = await requireRole("seeker");
  const data = await seekerInsights(account.id);
  const { applications } = data;

  if (!data.percentiles.length && !applications.total) {
    return (
      <div className="gradient-ring rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <p className="text-xl font-bold tracking-tight">Nothing to measure yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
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
        <Badge asChild className={label}>
          <h2 id="apps-heading">Applications</h2>
        </Badge>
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
          <Badge asChild className={label}>
            <h2 id="standing-heading">Where you stand</h2>
          </Badge>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.percentiles.map((p) => (
              <li
                key={p.skill}
                className="rounded-3xl border border-border bg-card p-5 shadow-soft"
              >
                <p className="font-semibold">{p.skill}</p>
                {/* A percentile only means something in a crowd: below five
                    verified people the score leads and the line says how many. */}
                <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                  <span className="text-gradient-brand">
                    {p.peers < 5 ? `${p.score}/100` : `top ${p.topPercent}%`}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {p.peers < 5
                    ? standingLabel(p)
                    : `${p.score}/100 · among ${p.peers} verified candidates`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.history.length > 0 && (
        <section aria-labelledby="progress-heading">
          <Badge asChild className={label}>
            <h2 id="progress-heading">Progress per skill</h2>
          </Badge>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {data.history.map((row) => (
              <div
                key={row.skill}
                className="rounded-3xl border border-border bg-card p-5 shadow-soft"
              >
                <div className="flex items-center justify-between gap-4">
                  <p className="font-semibold">{row.skill}</p>
                  <Badge variant="secondary" className="tabular-nums">
                    {row.points.length} graded
                  </Badge>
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
          <Badge asChild className={label}>
            <h2 id="demand-heading">Market demand</h2>
          </Badge>
          <div className="mt-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
            <BarList
              rows={data.demand.map((d) => ({
                label: d.skill,
                value: d.openings,
                detail: `median ₹${d.medianLakhs}L`,
              }))}
              unit={["role", "roles"]}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Open roles on TrueApply asking for each of your verified skills, with the
            median of their salary bands. Ask the coach what to learn next.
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
        <Badge className={label}>Insights</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Your numbers, <span className="text-gradient-hero">in context</span>.
        </h1>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Insights />
      </Suspense>
    </div>
  );
}
