import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { BarList } from "@/components/charts/bar-list";
import { Stat } from "@/components/charts/stat";
import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { isAdmin, platformStats } from "@/features/analytics/queries";
import { requireAccount } from "@/features/auth/queries";
import { formatDate } from "@/lib/format";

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
        <h2
          id="totals-heading"
          className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
        >
          Totals
        </h2>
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
          <h2
            id="reality-heading"
            className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
          >
            Reality Score distribution
          </h2>
          <div className="mt-5">
            <BarList
              rows={["verified", "likely", "suspicious", "unscored"]
                .filter((k) => s.reality[k])
                .map((k) => ({ label: verdictLabels[k], value: s.reality[k] }))}
            />
          </div>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Does the score predict behaviour?
          </h2>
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
          <p className="mt-4 text-xs text-muted-foreground">
            Share of applicants who got a first response, grouped by the role&apos;s
            verdict. A working detector shows verified roles answering far more often than
            suspicious ones.
          </p>
        </div>
      </section>

      <section aria-labelledby="health-heading" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border">
          <div className="border-b p-5 sm:p-6">
            <h2
              id="health-heading"
              className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
            >
              System health
            </h2>
          </div>
          <ul className="divide-y">
            {checks.map(([label, ok, detail]) => (
              <li
                key={label}
                className="flex items-center justify-between gap-4 p-4 text-sm"
              >
                <span>
                  {label}
                  <span className="block text-xs text-muted-foreground">{detail}</span>
                </span>
                <Badge variant={ok ? "default" : "outline"} className="tabular-nums">
                  {ok ? "OK" : "Check"}
                </Badge>
              </li>
            ))}
            <li className="flex items-center justify-between gap-4 p-4 text-sm">
              <span>
                Vector index
                <span className="block text-xs text-muted-foreground">
                  {s.vectors.jobs} roles · {s.vectors.seekers} seekers · {s.coachMessages}{" "}
                  coach messages
                </span>
              </span>
            </li>
          </ul>
        </div>
        <div className="rounded-2xl border border-border">
          <div className="border-b p-5 sm:p-6">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Cron runs
            </h2>
          </div>
          {s.cron.length ? (
            <ul className="divide-y">
              {s.cron.map((run) => (
                <li
                  key={run.id}
                  className="flex items-center justify-between gap-4 p-4 text-sm"
                >
                  <span>
                    {run.name}
                    <span className="block text-xs break-all text-muted-foreground tabular-nums">
                      {formatDate(run.ranAt)} · {run.durationMs} ms ·{" "}
                      {JSON.stringify(run.result).slice(0, 60)}
                    </span>
                  </span>
                  <Badge
                    variant={run.ok ? "default" : "outline"}
                    className="tabular-nums"
                  >
                    {run.ok ? "OK" : "Failed"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">No cron has run yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Admin
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Platform at a glance.
        </h1>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Admin />
      </Suspense>
    </div>
  );
}
