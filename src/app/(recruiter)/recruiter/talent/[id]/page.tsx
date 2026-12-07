import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { CandidateSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/features/auth/queries";
import { AiTag } from "@/features/challenges/components/ai-tag";
import { listCompanyJobs } from "@/features/jobs/queries";
import { InviteForm } from "@/features/talent/components/invite-form";
import {
  getCandidate,
  getMatchReasoning,
  listCandidateInvites,
} from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";
import { formatDate } from "@/lib/format";

import { BackLink, Eyebrow, SectionHeader } from "@/components/layout/page-header";
import { readTalentRef } from "@/features/talent/ref";

export const metadata: Metadata = {
  title: "Candidate",
  robots: { index: false },
};

type CandidatePageProps = PageProps<"/recruiter/talent/[id]">;

const inviteStatus = {
  pending: { variant: "warning", label: "Pending" },
  accepted: { variant: "success", label: "Accepted" },
  declined: { variant: "outline", label: "Declined" },
} as const;

async function Candidate({ params, searchParams }: CandidatePageProps) {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  if (!company) return null;

  const { id: reference } = await params;
  const userId = readTalentRef(company.id, reference);
  const candidate = userId ? await getCandidate(userId) : null;
  if (!candidate) notFound();

  const jobParam = (await searchParams).job;
  const requestedJobId = typeof jobParam === "string" ? jobParam : null;

  const [jobs, sent] = await Promise.all([
    listCompanyJobs(company.id),
    listCandidateInvites(candidate.id, company.id),
  ]);
  const openJobs = jobs
    .filter((job) => job.status === "open")
    .map((job) => ({
      id: job.id,
      title: job.title,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
    }));
  const initialJobId = openJobs.some((j) => j.id === requestedJobId)
    ? requestedJobId
    : null;
  const match = initialJobId ? await getMatchReasoning(initialJobId, candidate.id) : null;

  return (
    <div className="space-y-8">
      <BackLink href="/recruiter/talent">Talent pool</BackLink>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start">
        <div className="min-w-0 space-y-8">
          <div>
            <Eyebrow as="p">Anonymous profile</Eyebrow>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              {candidate.label}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {[
                candidate.level && experienceLevelLabels[candidate.level],
                candidate.location,
              ]
                .filter(Boolean)
                .join(" · ") || "Level and location not shared"}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-4">
            <div className="gradient-ring rounded-3xl bg-card p-5">
              <dt className="text-xs font-medium text-muted-foreground">
                Average verified
              </dt>
              <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                <span className="text-gradient-hero">{candidate.average}</span>
              </dd>
            </div>
            <div className="gradient-ring rounded-3xl bg-card p-5">
              <dt className="text-xs font-medium text-muted-foreground">
                Challenges graded
              </dt>
              <dd className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
                {candidate.graded}
              </dd>
            </div>
            <div className="col-span-2 rounded-3xl border border-border bg-card p-5 shadow-soft">
              <dt className="text-xs font-medium text-muted-foreground">Wants</dt>
              <dd className="mt-1 font-semibold">
                {candidate.preferredRoles.length
                  ? candidate.preferredRoles.join(", ")
                  : "Not specified"}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="skills-heading">
            <SectionHeader id="skills-heading" label="Skills" />
            <ul className="mt-4 flex flex-wrap gap-2">
              {candidate.verified.map((skill) => (
                <li key={skill.skill}>
                  <Badge className="h-7 gap-1.5 px-3">
                    {skill.skill}
                    {skill.mode === "ai_allowed" && <AiTag />}
                    <span className="tabular-nums opacity-70">{skill.score}</span>
                  </Badge>
                </li>
              ))}
              {candidate.claimed.map((skill) => (
                <li key={skill}>
                  <Badge
                    variant="outline"
                    className="h-7 px-3 font-normal text-muted-foreground"
                  >
                    {skill}
                  </Badge>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Filled badges are graded work samples. Outlined ones are self-reported.
              Name, photo and history stay hidden until they accept.
            </p>
          </section>

          {sent.length > 0 && (
            <section aria-labelledby="sent-heading">
              <SectionHeader
                id="sent-heading"
                label="Your invitations to this candidate"
              />
              <ul className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card shadow-soft">
                {sent.map((invite) => (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4 text-sm sm:px-5"
                  >
                    <span className="min-w-0 flex-1 basis-40 font-medium">
                      {invite.job.title}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(invite.createdAt)}
                      </span>
                      <Badge variant={inviteStatus[invite.status].variant}>
                        {inviteStatus[invite.status].label}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6 lg:sticky lg:top-24">
          <Eyebrow as="p">Invite</Eyebrow>
          <h2 className="mt-3 text-xl font-bold tracking-tight">Invite to interview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            They see the role, your range and your reasons before deciding.
          </p>
          <div className="mt-6">
            {openJobs.length ? (
              <InviteForm
                candidateId={reference}
                jobs={openJobs}
                initialJobId={initialJobId}
                initialMessage={match?.reasoning ?? ""}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Publish a role first.{" "}
                <Link
                  href="/recruiter/jobs/new"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Post a role
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function CandidatePage(props: CandidatePageProps) {
  return (
    <Suspense fallback={<CandidateSkeleton />}>
      <Candidate {...props} />
    </Suspense>
  );
}
