import {
  Banknote,
  Briefcase,
  CalendarDays,
  ExternalLink,
  MapPin,
  Timer,
  Users,
  WandSparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ManageJobSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db";
import { requireRole } from "@/features/auth/queries";
import { countJobApplicantsQuery } from "@/features/applications/queries";
import { regenerateChallenges } from "@/features/challenges/actions";
import { AiTaskButton } from "@/features/challenges/components/ai-task-button";
import {
  countJobSubmissionsQuery,
  listJobChallenges,
} from "@/features/challenges/queries";
import {
  challengeLanguageLabels,
  type ChallengeLanguage,
} from "@/features/challenges/schemas";
import { closeJob, publishJob } from "@/features/jobs/actions";
import { RealityBadge } from "@/features/jobs/components/reality-badge";
import { RealityBreakdown } from "@/features/jobs/components/reality-breakdown";
import { getCompanyJob } from "@/features/jobs/queries";
import { employmentTypeLabels, workplaceLabels } from "@/lib/constants";
import { experienceRange, formatDate, formatSalaryRange } from "@/lib/format";

import { JobStatusBadge } from "../../_components/job-status-badge";
import { BackLink, Eyebrow, SectionHeader } from "@/components/layout/page-header";
import { dailyAllowance } from "@/lib/usage";

export const metadata: Metadata = {
  title: "Manage role",
  robots: { index: false },
};

type ManageJobPageProps = PageProps<"/recruiter/jobs/[id]">;

// Set by the publish, regenerate and ranking actions when the writer is down
// or the day's allowance is used up.
const notices: Record<string, string> = {
  limit: `You have used today's ${dailyAllowance.writer} challenge writes or ${dailyAllowance.ranking} rankings. Try again tomorrow; nothing here was changed.`,
  "publish-failed":
    "Not published yet. The challenge writer is busy, and a role needs its challenges before anyone can apply. Your changes are saved, so publish again in a minute.",
  "regenerate-failed":
    "The challenge writer is busy, so the current challenges stay as they are. Try again in a minute.",
};

async function ManageJob({
  params,
  searchParams,
}: Pick<ManageJobPageProps, "params" | "searchParams">) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job) notFound();
  const notice = notices[String((await searchParams).notice ?? "")];

  const [challenges, [{ total: submissionCount }], [{ total: applicantCount }]] =
    await getDb().batch([
      listJobChallenges(job.id),
      countJobSubmissionsQuery(job.id),
      countJobApplicantsQuery(job.id),
    ]);

  return (
    <div className="space-y-8">
      <BackLink href="/recruiter/jobs">All roles</BackLink>

      {notice && (
        <p
          role="status"
          className="max-w-3xl rounded-2xl bg-warning px-4 py-3 text-sm text-warning-foreground"
        >
          {notice}
        </p>
      )}

      <div className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <JobStatusBadge status={job.status} className="h-7 px-3" />
          <RealityBadge score={job.realityScore} className="h-7 px-3" />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {job.title}
        </h1>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-foreground/75">
          <li className="flex items-center gap-2">
            <Banknote className="size-4 shrink-0 text-foreground/60" />
            {formatSalaryRange(job.salaryMin, job.salaryMax)} / year
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-foreground/60" />
            {job.location}
            {` · ${workplaceLabels[job.workplace]}`}
          </li>
          <li className="flex items-center gap-2">
            <Briefcase className="size-4 shrink-0 text-foreground/60" />
            {employmentTypeLabels[job.employmentType]} ·{" "}
            {experienceRange(job.experienceMin, job.experienceMax)}
            {job.openings > 1 && ` · ${job.openings} openings`}
          </li>
          <li className="flex items-center gap-2">
            <CalendarDays className="size-4 shrink-0 text-foreground/60" />
            Closes {formatDate(job.deadline)}
          </li>
        </ul>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild className="h-11 px-5">
          <Link href={`/recruiter/jobs/${job.id}/applicants`}>
            Applicants
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-white/20 px-1.5 text-xs tabular-nums">
              {applicantCount}
            </span>
          </Link>
        </Button>
        {job.status === "open" && (
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href={`/recruiter/jobs/${job.id}/matches`}>Find matches</Link>
          </Button>
        )}
        {job.status !== "archived" && (
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href={`/recruiter/jobs/${job.id}/edit`}>Edit</Link>
          </Button>
        )}
        {(job.status === "draft" || job.status === "closed") && (
          <form action={publishJob}>
            <input type="hidden" name="jobId" value={job.id} />
            <Button type="submit" className="h-11 px-5">
              {job.status === "draft" ? "Publish" : "Reopen"}
            </Button>
          </form>
        )}
        {job.status === "open" && (
          <>
            <Button asChild variant="ghost" className="h-11 px-4">
              <Link href={`/jobs/${job.slug}`}>
                View public page
                <ExternalLink data-icon="inline-end" />
              </Link>
            </Button>
            <form action={closeJob}>
              <input type="hidden" name="jobId" value={job.id} />
              <Button type="submit" variant="secondary" className="h-11 px-5">
                Close role
              </Button>
            </form>
          </>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="description-heading">
            <SectionHeader id="description-heading" label="Description" />
            <div className="mt-4 rounded-3xl border border-border bg-card p-5 text-[15px] leading-relaxed whitespace-pre-line shadow-soft sm:p-6">
              {job.description}
            </div>
          </section>

          <section aria-labelledby="challenges-heading">
            <SectionHeader
              id="challenges-heading"
              label={`Challenges · ${submissionCount} attempt${submissionCount === 1 ? "" : "s"}`}
              actions={
                <>
                  {submissionCount > 0 && (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/recruiter/jobs/${job.id}/submissions`}>
                        Review submissions
                      </Link>
                    </Button>
                  )}
                  {job.status !== "archived" && (
                    <Button asChild variant="ghost" size="sm">
                      <Link href={`/recruiter/jobs/${job.id}/challenges/new`}>
                        Add a brief
                      </Link>
                    </Button>
                  )}
                  {job.status !== "archived" &&
                    challenges.length > 0 &&
                    !challenges.some((challenge) => challenge.mode === "ai_allowed") && (
                      <AiTaskButton jobId={job.id} />
                    )}
                  {job.status !== "archived" && (
                    <form action={regenerateChallenges}>
                      <input type="hidden" name="jobId" value={job.id} />
                      <Button type="submit" variant="outline" size="sm">
                        <WandSparkles data-icon="inline-start" />
                        {challenges.length ? "Regenerate" : "Generate challenges"}
                      </Button>
                    </form>
                  )}
                </>
              }
            />
            {challenges.length ? (
              <ol className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card shadow-soft">
                {challenges.map((challenge, index) => (
                  <li key={challenge.id} className="flex gap-4 p-5 sm:p-6">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white tabular-nums">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold tracking-tight">{challenge.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {challenge.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {challenge.mode === "ai_allowed" && (
                          <Badge variant="outline">AI allowed</Badge>
                        )}
                        <Badge>{challenge.skill}</Badge>
                        <Badge variant="secondary" className="capitalize">
                          {challenge.difficulty}
                        </Badge>
                        <Badge variant="secondary">
                          <Timer />
                          {challenge.timeLimitMinutes} min
                        </Badge>
                        {challenge.language && (
                          <Badge variant="outline">
                            {challengeLanguageLabels[
                              challenge.language as ChallengeLanguage
                            ] ?? challenge.language}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 rounded-3xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">
                Challenges are generated from the description when you publish. Candidates
                cannot apply without them.
              </p>
            )}
          </section>

          <section aria-labelledby="skills-heading">
            <SectionHeader id="skills-heading" label="Skills" />
            <ul className="mt-4 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <li key={skill}>
                  <Badge variant="outline" className="h-7 px-3 font-normal">
                    {skill}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:h-fit">
          <section
            aria-labelledby="reality-heading"
            className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
          >
            <div className="flex items-end justify-between gap-4">
              <Eyebrow as="h2" id="reality-heading">
                Reality Score
              </Eyebrow>
              <p className="text-4xl font-bold tracking-tight tabular-nums">
                <span className="text-gradient-hero">{job.realityScore ?? "—"}</span>
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  / 100
                </span>
              </p>
            </div>
            <div className="mt-5">
              {job.realityBreakdown?.length ? (
                <RealityBreakdown signals={job.realityBreakdown} />
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Publish to get scored. Candidates see this breakdown on the public page.
                </p>
              )}
            </div>
          </section>

          <dl className="grid grid-cols-2 gap-4">
            <Link
              href={`/recruiter/jobs/${job.id}/applicants`}
              className="gradient-ring rounded-3xl bg-card p-5 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft"
            >
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Users className="size-3.5" />
                Applicants
              </dt>
              <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                {applicantCount}
              </dd>
            </Link>
            <Link
              href={`/recruiter/jobs/${job.id}/submissions`}
              className="gradient-ring rounded-3xl bg-card p-5 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft"
            >
              <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Timer className="size-3.5" />
                Attempts
              </dt>
              <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                {submissionCount}
              </dd>
            </Link>
          </dl>
        </aside>
      </div>
    </div>
  );
}

export default function ManageJobPage({ params, searchParams }: ManageJobPageProps) {
  return (
    <Suspense fallback={<ManageJobSkeleton />}>
      <ManageJob params={params} searchParams={searchParams} />
    </Suspense>
  );
}
