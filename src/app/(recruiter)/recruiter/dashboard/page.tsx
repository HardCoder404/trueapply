import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";

import Link from "next/link";
import { connection } from "next/server";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { countWaitingApplicants } from "@/features/applications/queries";
import { ProfileCompletion } from "@/features/auth/components/profile-completion";
import { recruiterCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

async function RecruiterDashboard() {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  const completion = recruiterCompletion(company);
  const waiting = company ? await countWaitingApplicants(company.id) : 0;

  return (
    <div className="space-y-10">
      <div>
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Welcome
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {company?.name ?? account.name}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Signed in as {account.name}
          {waiting > 0 && (
            <>
              {" "}
              ·{" "}
              <span className="text-foreground">
                {waiting} applicant{waiting === 1 ? "" : "s"} waiting for a first response
              </span>
            </>
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/recruiter/jobs/new">Post a role</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href="/recruiter/jobs">Manage roles</Link>
          </Button>
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href="/recruiter/talent">Browse talent</Link>
          </Button>
          <Button asChild variant="ghost" className="h-11 px-4 text-sm">
            <Link href="/recruiter/analytics">Analytics</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <ProfileCompletion completion={completion} />

        <section
          aria-labelledby="company-heading"
          className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="company-heading"
              className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Company
            </h2>
            {company?.verified ? (
              <Badge className="tabular-nums">Verified domain</Badge>
            ) : (
              <Badge variant="outline" className="tabular-nums">
                Unverified
              </Badge>
            )}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Domain
              </dt>
              <dd className="mt-1 font-medium">{company?.domain ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Size
              </dt>
              <dd className="mt-1 font-medium">
                {company?.size ? `${company.size} people` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Industry
              </dt>
              <dd className="mt-1 font-medium">{company?.industry ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Response rate
              </dt>
              <dd className="mt-1 font-medium">No applicants yet</dd>
            </div>
          </dl>
          {!company?.verified && (
            <p className="mt-4 text-xs text-muted-foreground">
              Sign up with an email on your company domain to earn the verified mark. It
              adds 15 points to every Reality Score.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function RecruiterDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RecruiterDashboard />
    </Suspense>
  );
}
