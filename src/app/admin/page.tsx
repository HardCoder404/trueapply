import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Eyebrow, PageHeader, SectionHeader } from "@/components/layout/page-header";
import { BarList } from "@/components/charts/bar-list";
import { Stat } from "@/components/charts/stat";
import { BarListSkeleton, StatCardSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Badge } from "@/components/ui/badge";
import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { isAdmin, platformStats } from "@/features/analytics/queries";
import { requireAccount } from "@/features/auth/queries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

const verdictLabels: Record<string, string> = {
  verified: "Verified (80+)",
  likely: "Likely real (55–79)",
  suspicious: "Suspicious (<55)",
  unscored: "Not scored",
};

async function Admin() {
  await connection();
  const account = await requireAccount();
  if (!isAdmin(account.email)) notFound();

  const s = await platformStats();
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
  const checks: Array<[string, boolean, string]> = [
    ["Database", s.dbLatencyMs < 500, `${s.dbLatencyMs} ms round trip`],
    ["Groq", s.env.groq, s.env.groq ? "key present" : "GROQ_API_KEY missing"],
    [
      "Email",
      s.env.resend,
      s.env.resend ? "Resend configured" : "RESEND_API_KEY or EMAIL_FROM missing",
    ],
    ["Cron secret", s.env.cronSecret, s.env.cronSecret ? "set" : "CRON_SECRET missing"],
    [
      "Embedding model",
      s.env.modelCache,
      s.env.modelCache ? "cached on disk" : "will download on first use",
    ],
  ];

  return (
    <div className="space-y-10">
      <section aria-labelledby="totals-heading">
        <SectionHeader id="totals-heading" label="Totals" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Users"
            value={sum(s.users)}
            hint={`${s.users.seeker ?? 0} seekers · ${s.users.recruiter ?? 0} recruiters`}
          />
          <Stat
            label="Roles"
            value={sum(s.jobs)}
            hint={`${s.jobs.open ?? 0} open · ${s.jobs.draft ?? 0} draft · ${(s.jobs.closed ?? 0) + (s.jobs.archived ?? 0)} closed`}
          />
          <Stat
            label="Applications"
            value={s.applications}
            hint={`${s.graded} graded challenge attempts`}
          />
          <Stat
            label="Invitations"
            value={sum(s.invites)}
            hint={`${s.invites.accepted ?? 0} accepted · ${s.invites.declined ?? 0} declined`}
          />
        </div>
      </section>

      <section aria-labelledby="reality-heading" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <Eyebrow as="h2" id="reality-heading">
            Reality Score distribution
          </Eyebrow>
          <div className="mt-5">
            <BarList
              rows={["verified", "likely", "suspicious", "unscored"]
                .filter((k) => s.reality[k])
                .map((k) => ({ label: verdictLabels[k], value: s.reality[k] }))}
            />
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <Eyebrow as="h2">Does the score predict behaviour?</Eyebrow>
          {s.behaviour.length ? (
            <div className="mt-5">
              <BarList
                rows={s.behaviour.map((b) => ({
                  label: verdictLabels[b.verdict],
                  value: b.responseRate ?? 0,
                  detail: `${b.applications} application${b.applications === 1 ? "" : "s"}`,
                }))}
                max={100}
                unit="%"
              />
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No applications yet.</p>
          )}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Share of applicants who got a first response, grouped by the role&apos;s
            verdict. A working detector shows verified roles answering far more often than
            suspicious ones.
          </p>
        </div>
      </section>

      <section aria-labelledby="health-heading" className="grid gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          <div className="border-b border-border p-5 sm:p-6">
            <Eyebrow as="h2" id="health-heading">
              System health
            </Eyebrow>
          </div>
          <ul className="divide-y divide-border">
            {checks.map(([label, ok, detail]) => (
              <li
                key={label}
                className="flex items-center justify-between gap-4 p-4 text-sm sm:px-6"
              >
                <span>
                  <span className="font-medium">{label}</span>
                  <span className="block text-xs text-muted-foreground">{detail}</span>
                </span>
                <Badge variant={ok ? "success" : "warning"} className="h-7 px-3">
                  {ok ? "OK" : "Check"}
                </Badge>
              </li>
            ))}
            <li className="flex items-center justify-between gap-4 p-4 text-sm sm:px-6">
              <span>
                <span className="font-medium">Vector index</span>
                <span className="block text-xs text-muted-foreground">
                  {s.vectors.jobs} roles · {s.vectors.seekers} seekers · {s.coachMessages}{" "}
                  coach messages
                </span>
              </span>
            </li>
          </ul>
        </div>
        <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          <div className="border-b border-border p-5 sm:p-6">
            <Eyebrow as="h2">Cron runs</Eyebrow>
          </div>
          {s.cron.length ? (
            <ul className="divide-y divide-border">
              {s.cron.map((run) => (
                <li
                  key={run.id}
                  className="flex items-center justify-between gap-4 p-4 text-sm sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="font-medium">{run.name}</span>
                    <span className="block text-xs break-all text-muted-foreground tabular-nums">
                      {formatDate(run.ranAt)} · {run.durationMs} ms ·{" "}
                      {JSON.stringify(run.result).slice(0, 60)}
                    </span>
                  </span>
                  <Badge
                    variant={run.ok ? "success" : "destructive"}
                    className="h-7 shrink-0 px-3"
                  >
                    {run.ok ? "OK" : "Failed"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted-foreground sm:px-6">
              No cron has run yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

const panel = "rounded-3xl border border-border bg-card shadow-soft";

// Totals, the two Reality Score panels, then health and cron runs.
function AdminSkeleton() {
  return (
    <Loading className="space-y-10">
      <div>
        <Bone className="h-7 w-16" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((stat) => (
            <StatCardSkeleton key={stat} />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {["w-44", "w-56"].map((width) => (
          <div key={width} className={cn(panel, "p-5 sm:p-6")}>
            <Bone className={cn("h-7", width)} />
            <div className="mt-5">
              <BarListSkeleton rows={1} />
            </div>
            <Line size="xs" box="mt-4" className="w-full" />
            <Line size="xs" className="w-2/3" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {[6, 3].map((rows, list) => (
          <div key={list} className={cn(panel, "overflow-hidden")}>
            <div className="border-b border-border p-5 sm:p-6">
              <Bone className="h-7 w-28" />
            </div>
            <ul className="divide-y divide-border">
              {Array.from({ length: rows }, (_, row) => (
                <li
                  key={row}
                  className="flex items-center justify-between gap-4 p-4 sm:px-6"
                >
                  <div>
                    <Line className="w-32" />
                    <Line size="xs" className="w-44" />
                  </div>
                  <Bone className="h-7 w-11" />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Loading>
  );
}

export default function AdminPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Admin"
        title={
          <>
            Platform at a <span className="text-gradient-hero">glance</span>.
          </>
        }
        description="Live totals, whether the Reality Score predicts recruiter behaviour, and the health of every dependency."
      />
      <Suspense fallback={<AdminSkeleton />}>
        <Admin />
      </Suspense>
    </div>
  );
}
