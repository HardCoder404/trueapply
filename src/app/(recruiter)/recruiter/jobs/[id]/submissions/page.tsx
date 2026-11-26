import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { EvaluationSummary } from "@/features/challenges/components/evaluation-summary";
import { IntegrityNote } from "@/features/challenges/components/integrity-note";
import { listJobSubmissions } from "@/features/challenges/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { formatDate } from "@/lib/format";

import { Initials } from "@/components/layout/initials";
import { BackLink, Eyebrow, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Submissions",
  robots: { index: false },
};

type SubmissionsPageProps = PageProps<"/recruiter/jobs/[id]/submissions">;

const statusCopy = {
  started: "In progress",
  submitted: "Grading",
  evaluated: "Scored",
  failed: "Closed",
} as const;

async function Submissions({ params }: Pick<SubmissionsPageProps, "params">) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job) notFound();

  const candidates = await listJobSubmissions(job.id);

  return (
    <div className="space-y-8">
      <BackLink href={`/recruiter/jobs/${job.id}`}>{job.title}</BackLink>

      <PageHeader
        eyebrow="Submissions"
        title={
          <>
            {candidates.length} candidate{candidates.length === 1 ? "" : "s"}{" "}
            <span className="text-gradient-hero">tried this role</span>.
          </>
        }
        description="Ranked by best score. Open a submission to read the code, the grader's notes and how the attempt went."
      />

      {candidates.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          No attempts yet. Share the public page to get candidates in.
        </p>
      ) : (
        <ul className="space-y-5">
          {candidates.map(({ user, submissions }) => (
            <li
              key={user.id}
              className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
                <div className="flex min-w-0 items-center gap-3">
                  <Initials name={user.name} />
                  <div className="min-w-0">
                    <h2 className="font-bold tracking-tight">
                      {user.handle ? (
                        <Link
                          href={`/u/${user.handle}`}
                          className="tap-target underline-offset-4 hover:underline"
                        >
                          {user.name}
                        </Link>
                      ) : (
                        user.name
                      )}
                    </h2>
                    {user.seekerProfile?.headline && (
                      <p className="truncate text-sm text-muted-foreground">
                        {user.seekerProfile.headline}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="h-7 px-3 tabular-nums">
                    {submissions.filter((s) => s.status === "evaluated").length} /{" "}
                    {submissions.length} scored
                  </Badge>
                  {job.status === "open" && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/recruiter/talent/${user.id}?job=${job.id}`}>
                        Invite to interview
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              <ul className="divide-y divide-border">
                {submissions.map((submission) => (
                  <li key={submission.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-5 transition-colors hover:bg-muted/50 sm:px-6">
                        <span className="min-w-0">
                          <span className="block font-medium">
                            {submission.challenge.title}
                          </span>
                          <span className="block text-sm text-muted-foreground">
                            {submission.challenge.skill}
                            {!submission.challenge.active &&
                              " · retired challenge"} · {formatDate(submission.startedAt)}
                          </span>
                        </span>
                        <span className="flex items-center gap-3">
                          <IntegrityNote integrity={submission.integrity} compact />
                          {submission.status === "evaluated" ? (
                            <span className="text-lg font-bold tracking-tight tabular-nums">
                              {submission.score}
                              <span className="text-sm font-normal text-muted-foreground">
                                {" "}
                                / 100
                              </span>
                            </span>
                          ) : (
                            <Badge variant="secondary">
                              {statusCopy[submission.status]}
                            </Badge>
                          )}
                          <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                        </span>
                      </summary>

                      <div className="space-y-6 border-t border-border bg-muted/40 p-5 sm:p-6">
                        {submission.status === "evaluated" &&
                        submission.score != null &&
                        submission.breakdown ? (
                          <EvaluationSummary
                            score={submission.score}
                            feedback={submission.feedback ?? ""}
                            breakdown={submission.breakdown}
                          />
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            {submission.code
                              ? "Submitted, grading did not complete."
                              : "No answer was submitted."}
                          </p>
                        )}

                        <IntegrityNote integrity={submission.integrity} />

                        {submission.code && (
                          <div>
                            <Eyebrow as="h3">Submission</Eyebrow>
                            <pre className="mt-3 max-h-[32rem] overflow-auto rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
                              {submission.code}
                            </pre>
                          </div>
                        )}
                        {submission.runOutput && (
                          <div>
                            <Eyebrow as="h3">Run output</Eyebrow>
                            <pre className="mt-3 max-h-48 overflow-auto rounded-2xl border border-border bg-card p-4 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
                              {submission.runOutput}
                            </pre>
                          </div>
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SubmissionsPage({ params }: SubmissionsPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Submissions params={params} />
    </Suspense>
  );
}
