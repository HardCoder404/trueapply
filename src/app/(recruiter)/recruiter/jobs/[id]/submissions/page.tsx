import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { SubmissionsSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApplicantContact } from "@/features/applications/components/applicant-contact";
import { requireRole } from "@/features/auth/queries";
import { flowScore } from "@/features/challenges/authorship";
import { submissionStatusCopy } from "@/features/challenges/components/challenge-card";
import { DefenseSummary } from "@/features/challenges/components/defense-summary";
import { EvaluationSummary } from "@/features/challenges/components/evaluation-summary";
import { IntegrityNote } from "@/features/challenges/components/integrity-note";
import { CameraGallery } from "@/features/challenges/proctor/camera-gallery";
import { SnapshotReplay } from "@/features/challenges/components/snapshot-replay";
import { listJobSubmissions } from "@/features/challenges/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { formatDate } from "@/lib/format";

import { Initials } from "@/components/layout/initials";
import { BackLink, Eyebrow, PageHeader } from "@/components/layout/page-header";
import { talentRef } from "@/features/talent/ref";

export const metadata: Metadata = {
  title: "Submissions",
  robots: { index: false },
};

type SubmissionsPageProps = PageProps<"/recruiter/jobs/[id]/submissions">;

// One line on how the code grew, from the half-minute snapshots.
function flowLine(points: Array<{ chars: number; takenAt: Date }>) {
  const flow = flowScore(points);
  if (flow === null) return "Too few snapshots to judge how the code grew.";
  if (flow >= 70)
    return `The code grew steadily across ${points.length} snapshots (flow ${flow}).`;
  if (flow >= 40)
    return `The code arrived unevenly across ${points.length} snapshots (flow ${flow}).`;
  return `Most of the code landed in one jump (flow ${flow}).`;
}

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
        description="Ranked by best verified score: the code score scaled by how sure we are the candidate wrote and understands it. Open a submission to read the code, the grader's notes, the explain-your-code round and a replay of the attempt."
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
                    <h2 className="flex items-center gap-1.5 font-bold tracking-tight">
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
                      {isVerifiedPerson(
                        user.emailVerified,
                        user.skillScores.length,
                        user.seekerProfile,
                      ) && <VerifiedTick className="size-5" />}
                    </h2>
                    {user.seekerProfile?.headline && (
                      <p className="truncate text-sm text-muted-foreground">
                        {user.seekerProfile.headline}
                      </p>
                    )}
                    <ApplicantContact
                      email={user.email}
                      profile={user.seekerProfile}
                      className="mt-1"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="h-7 px-3 tabular-nums">
                    {submissions.filter((s) => s.status === "evaluated").length} /{" "}
                    {submissions.length} scored
                  </Badge>
                  {job.status === "open" && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        href={`/recruiter/talent/${talentRef(job.companyId, user.id)}?job=${job.id}`}
                      >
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
                        <span className="flex flex-wrap items-center justify-end gap-3">
                          {submission.challenge.liveForUserId && (
                            <Badge>Live round</Badge>
                          )}
                          {submission.challenge.mode === "ai_allowed" ? (
                            <Badge variant="secondary">AI allowed</Badge>
                          ) : (
                            <IntegrityNote
                              integrity={submission.integrity}
                              proctoring={submission.proctoring}
                              compact
                            />
                          )}
                          {submission.authorship != null &&
                            submission.authorship < 50 && (
                              <Badge variant="warning">Low authorship</Badge>
                            )}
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
                              {submissionStatusCopy[submission.status]}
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
                            codeScore={submission.codeScore}
                            authorship={submission.authorship}
                            aiAllowed={submission.challenge.mode === "ai_allowed"}
                            endedEarly={submission.proctoring?.endedForLeaving ?? false}
                            feedback={submission.feedback ?? ""}
                            breakdown={submission.breakdown}
                          />
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            {submission.status === "defending"
                              ? `Code scored ${submission.codeScore}. The explain-your-code round is still open.`
                              : submission.code
                                ? "Submitted, grading did not complete."
                                : "No answer was submitted."}
                          </p>
                        )}

                        {submission.defense?.answeredAt && (
                          <DefenseSummary defense={submission.defense} forRecruiter />
                        )}

                        {submission.challenge.mode === "ai_allowed" &&
                          submission.challenge.answerKey && (
                            <div>
                              <Eyebrow as="h3">Planted defects</Eyebrow>
                              <ul className="mt-3 space-y-2 text-sm">
                                {submission.challenge.answerKey
                                  .split("\n")
                                  .filter(Boolean)
                                  .map((defect) => (
                                    <li key={defect} className="flex gap-2.5">
                                      <span
                                        aria-hidden
                                        className="mt-2 size-1.5 shrink-0 rounded-full bg-brand"
                                      />
                                      {defect}
                                    </li>
                                  ))}
                              </ul>
                              <p className="mt-2 text-xs text-muted-foreground">
                                The grader&apos;s key for this AI-written draft.
                                Candidates never see it.
                              </p>
                            </div>
                          )}

                        <div>
                          <Eyebrow as="h3">How the attempt went</Eyebrow>
                          <div className="mt-3">
                            <IntegrityNote
                              integrity={submission.integrity}
                              proctoring={submission.proctoring}
                              startedAt={submission.startedAt}
                            />
                          </div>
                          {submission.challenge.mode !== "ai_allowed" && (
                            <div className="mt-4">
                              <CameraGallery submissionId={submission.id} />
                            </div>
                          )}
                          {submission.challenge.mode === "ai_allowed" && (
                            <p className="mt-3 text-sm text-muted-foreground">
                              AI tools were allowed on this task, so these signals are
                              context only. Authorship comes from the explain-your-code
                              round.
                            </p>
                          )}
                          {submission.code && (
                            <div className="mt-4 space-y-3">
                              <p className="text-sm text-muted-foreground">
                                {flowLine(
                                  submission.submittedAt
                                    ? [
                                        ...submission.snapshots,
                                        {
                                          chars: submission.code.length,
                                          takenAt: submission.submittedAt,
                                        },
                                      ]
                                    : submission.snapshots,
                                )}
                              </p>
                              {submission.snapshots.length > 0 && (
                                <SnapshotReplay submissionId={submission.id} />
                              )}
                            </div>
                          )}
                        </div>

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
                            <Eyebrow as="h3">
                              Run output, as the browser reported it
                            </Eyebrow>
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
    <Suspense fallback={<SubmissionsSkeleton />}>
      <Submissions params={params} />
    </Suspense>
  );
}
