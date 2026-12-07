import { Banknote, CalendarDays, FilePlus2, MapPin, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { CompanyJobsSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { RealityBadge } from "@/features/jobs/components/reality-badge";
import { listCompanyJobs } from "@/features/jobs/queries";
import { workplaceLabels } from "@/lib/constants";
import { formatDate, formatSalaryRange } from "@/lib/format";

import { JobStatusBadge } from "../_components/job-status-badge";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Your roles",
  robots: { index: false },
};

async function CompanyJobs() {
  await connection();
  const account = await requireRole("recruiter");
  const jobs = account.company ? await listCompanyJobs(account.company.id) : [];

  if (!jobs.length) {
    return (
      <div className="rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-soft">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-br from-[#9ab8ff] to-[#3d6dff] text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]">
          <FilePlus2 className="size-7" strokeWidth={1.75} />
        </span>
        <p className="mt-5 text-lg font-bold tracking-tight">
          You have not posted a role yet.
        </p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Every posting is scored before it goes live, so candidates can trust it.
        </p>
        <Button asChild size="lg" className="mt-7">
          <Link href="/recruiter/jobs/new">Post your first role</Link>
        </Button>
      </div>
    );
  }

  const open = jobs.filter((job) => job.status === "open").length;
  const drafts = jobs.filter((job) => job.status === "draft").length;

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {jobs.length} role{jobs.length === 1 ? "" : "s"} · {open} open
        {drafts > 0 && ` · ${drafts} draft${drafts === 1 ? "" : "s"}`}
      </p>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {jobs.map((job) => (
          <li key={job.id} className="min-w-0">
            <article className="relative flex h-full flex-col rounded-3xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-lift sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <JobStatusBadge status={job.status} className="h-7 px-3" />
                <RealityBadge score={job.realityScore} className="h-7 px-3" />
              </div>
              <h2 className="mt-4 text-lg leading-snug font-bold tracking-tight">
                <Link
                  href={`/recruiter/jobs/${job.id}`}
                  className="after:absolute after:inset-0"
                >
                  {job.title}
                </Link>
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground/75">
                <li className="flex items-center gap-2">
                  <Banknote className="size-4 shrink-0 text-foreground/60" />
                  {formatSalaryRange(job.salaryMin, job.salaryMax)} / year
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="size-4 shrink-0 text-foreground/60" />
                  <span className="truncate">
                    {job.location}
                    {` · ${workplaceLabels[job.workplace]}`}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <CalendarDays className="size-4 shrink-0 text-foreground/60" />
                  Closes {formatDate(job.deadline)}
                </li>
              </ul>
              {job.skills.length > 0 && (
                <ul className="mt-auto flex flex-wrap gap-1.5 pt-5">
                  {job.skills.slice(0, 3).map((skill) => (
                    <li key={skill}>
                      <Badge variant="secondary">{skill}</Badge>
                    </li>
                  ))}
                  {job.skills.length > 3 && (
                    <li>
                      <Badge variant="secondary" className="tabular-nums">
                        +{job.skills.length - 3}
                      </Badge>
                    </li>
                  )}
                </ul>
              )}
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RecruiterJobsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Roles"
        title={
          <>
            Your <span className="text-gradient-hero">postings</span>
          </>
        }
        description="Every role is scored before candidates see it. Open one to manage applicants, briefs and the public page."
        actions={
          <Button asChild className="h-11 px-5">
            <Link href="/recruiter/jobs/new">
              <Plus data-icon="inline-start" />
              Post a role
            </Link>
          </Button>
        }
      />

      <Suspense fallback={<CompanyJobsSkeleton />}>
        <CompanyJobs />
      </Suspense>
    </div>
  );
}
