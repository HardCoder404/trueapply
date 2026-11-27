import { CircleAlert, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BulkBar, bulkFormId } from "@/features/applications/components/bulk-bar";
import { LiveRoundButton } from "@/features/applications/components/live-round-button";
import { StageBadge, stageLabels } from "@/features/applications/components/stage-badge";
import { StageForm } from "@/features/applications/components/stage-form";
import { listJobApplicants } from "@/features/applications/queries";
import {
  applicantFiltersSchema,
  type ApplicantFilters,
} from "@/features/applications/schemas";
import { requireRole } from "@/features/auth/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import {
  applicationStages,
  experienceLevelLabels,
  experienceLevels,
  liveRoundStages,
  recruiterResponseWindowDays,
} from "@/lib/constants";
import { daysSince, formatDate } from "@/lib/format";

import { Initials } from "@/components/layout/initials";
import { BackLink, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Applicants",
  robots: { index: false },
};

type ApplicantsPageProps = PageProps<"/recruiter/jobs/[id]/applicants">;

// Where a requested live round stands, in the recruiter's words.
const liveRoundCopy = {
  requested: "Live round sent, not started",
  started: "Live round in progress",
  submitted: "Live round being graded",
  defending: "Live round: explaining the code",
  evaluated: "Live round scored",
  failed: "Live round closed without a score",
} as const;

function Filters({ jobId, filters }: { jobId: string; filters: ApplicantFilters }) {
  return (
    <form
      method="get"
      action={`/recruiter/jobs/${jobId}/applicants`}
      className="grid gap-3 rounded-3xl border border-border bg-card p-3 shadow-soft sm:grid-cols-2 lg:grid-cols-[auto_1fr_auto_auto_auto]"
    >
      <label className="sr-only" htmlFor="min">
        Minimum score
      </label>
      <Input
        id="min"
        name="min"
        type="number"
        min={0}
        max={100}
        placeholder="Min score"
        defaultValue={filters.min ?? ""}
        className="lg:w-32"
      />
      <label className="sr-only" htmlFor="skill">
        Skill
      </label>
      <Input
        id="skill"
        name="skill"
        placeholder="Has skill"
        defaultValue={filters.skill ?? ""}
      />
      <label className="sr-only" htmlFor="level">
        Experience
      </label>
      <Select id="level" name="level" defaultValue={filters.level ?? ""}>
        <option value="">Any experience</option>
        {experienceLevels.map((level) => (
          <option key={level} value={level}>
            {experienceLevelLabels[level]}
          </option>
        ))}
      </Select>
      <label className="sr-only" htmlFor="stage">
        Stage
      </label>
      <Select id="stage" name="stage" defaultValue={filters.stage ?? ""}>
        <option value="">Any stage</option>
        {applicationStages.map((stage) => (
          <option key={stage} value={stage}>
            {stageLabels[stage]}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="outline" className="h-11 px-4">
        <SlidersHorizontal data-icon="inline-start" />
        Filter
      </Button>
    </form>
  );
}

async function Applicants({ params, searchParams }: ApplicantsPageProps) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job) notFound();

  const parsed = applicantFiltersSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const rows = await listJobApplicants(job.id, filters);
  const waiting = rows.filter((row) => row.status === "applied").length;

  return (
    <div className="space-y-8">
      <BackLink href={`/recruiter/jobs/${job.id}`}>{job.title}</BackLink>

      <PageHeader
        eyebrow="Applicants"
        title={
          <>
            {rows.length} applicant{rows.length === 1 ? "" : "s"}, ranked by{" "}
            <span className="text-gradient-hero">score</span>.
          </>
        }
        description="Everyone here finished a challenge for this role. Move them through stages with a reason they will read."
        actions={
          waiting > 0 && (
            <p className="inline-flex min-h-11 items-center highlight-pill px-5 text-sm font-semibold">
              {waiting} waiting for a first response
            </p>
          )
        }
      />

      <div className="space-y-4">
        <Filters jobId={job.id} filters={filters} />
        {rows.length > 0 && <BulkBar />}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          No applicants match. Candidates apply after completing a challenge, so share the
          public page.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((application) => {
            const profile = application.user.seekerProfile;
            const live = application.liveRound;
            const stale =
              application.status === "applied" &&
              daysSince(application.appliedAt) >= recruiterResponseWindowDays;
            return (
              <li
                key={application.id}
                className={`overflow-hidden rounded-3xl border bg-card shadow-soft ${stale ? "border-warning-foreground/40" : "border-border"}`}
              >
                <div className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
                  <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-input transition-colors has-checked:border-primary has-checked:bg-accent">
                    <input
                      type="checkbox"
                      name="ids"
                      value={application.id}
                      form={bulkFormId}
                      className="size-4 accent-primary"
                      aria-label={`Select ${application.user.name}`}
                    />
                  </label>
                  <Initials name={application.user.name} className="hidden sm:grid" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h2 className="flex items-center gap-1.5 text-lg font-bold tracking-tight">
                        {application.user.handle ? (
                          <Link
                            href={`/u/${application.user.handle}`}
                            className="tap-target underline-offset-4 hover:underline"
                          >
                            {application.user.name}
                          </Link>
                        ) : (
                          application.user.name
                        )}
                        {isVerifiedPerson(
                          application.user.emailVerified,
                          application.user.skillScores.length,
                        ) && <VerifiedTick className="size-5" />}
                      </h2>
                      <StageBadge stage={application.status} className="h-7 px-3" />
                      {stale && (
                        <Badge variant="warning" className="h-7 px-3">
                          <CircleAlert />
                          Waiting {daysSince(application.appliedAt)} days
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[
                        profile?.headline,
                        profile?.experienceLevel &&
                          experienceLevelLabels[profile.experienceLevel],
                        profile?.location,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {profile?.skills.length ? (
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {profile.skills.slice(0, 8).map((skill) => (
                          <li key={skill}>
                            <Badge variant="secondary">{skill}</Badge>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {application.note && (
                      <p className="mt-4 rounded-2xl bg-muted px-4 py-3 text-sm leading-relaxed">
                        &ldquo;{application.note}&rdquo;
                      </p>
                    )}
                    <p className="mt-3 text-xs text-muted-foreground">
                      Applied {formatDate(application.appliedAt)}
                      {application.reason && ` · last reason: “${application.reason}”`}
                      {profile?.resumeUrl && (
                        <>
                          {" · "}
                          <a
                            href={profile.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tap-target font-medium text-primary underline-offset-4 hover:underline"
                          >
                            Resume
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="order-last flex basis-full items-center justify-between gap-4 border-t border-border pt-4 sm:order-none sm:basis-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <div className="flex items-stretch gap-2">
                      <div className="gradient-ring rounded-2xl px-5 py-3 text-center">
                        <p className="text-xs font-medium text-muted-foreground">
                          Skill score
                        </p>
                        <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
                          <span className="text-gradient-hero">
                            {application.skillScore ?? "—"}
                          </span>
                        </p>
                      </div>
                      {live?.status === "evaluated" && (
                        <div className="rounded-2xl border border-border px-5 py-3 text-center">
                          <p className="text-xs font-medium text-muted-foreground">
                            Live score
                          </p>
                          <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
                            {live.score ?? "—"}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Link
                        href={`/recruiter/jobs/${job.id}/submissions`}
                        className="tap-target text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        See submissions
                      </Link>
                      {live && live.status !== "evaluated" && (
                        <Badge variant="secondary">{liveRoundCopy[live.status]}</Badge>
                      )}
                      {!live &&
                        liveRoundStages.some((stage) => stage === application.status) && (
                          <LiveRoundButton applicationId={application.id} />
                        )}
                    </div>
                  </div>
                </div>
                <div className="border-t border-border bg-muted/40 p-5 sm:p-6">
                  <StageForm
                    applicationId={application.id}
                    current={application.status}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ApplicantsPage(props: ApplicantsPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Applicants {...props} />
    </Suspense>
  );
}
