import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { NewBriefSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { requireRole } from "@/features/auth/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { BriefForm } from "@/features/talent/components/brief-form";

import { BackLink, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "New challenge",
  robots: { index: false },
};

type NewBriefPageProps = PageProps<"/recruiter/jobs/[id]/challenges/new">;

async function NewBrief({ params }: Pick<NewBriefPageProps, "params">) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job || job.status === "archived") notFound();

  return (
    <div className="space-y-8">
      <BackLink href={`/recruiter/jobs/${job.id}`}>{job.title}</BackLink>
      <PageHeader
        eyebrow="Challenge brief"
        title={
          <>
            Post a <span className="text-gradient-hero">real problem</span>.
          </>
        }
        description="Candidates solve it under the same timer and grader as the generated challenges. Top solvers show up first in your submissions, ready to invite."
      />
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
        <BriefForm jobId={job.id} defaultSkill={job.skills[0] ?? ""} />
      </div>
    </div>
  );
}

export default function NewBriefPage({ params }: NewBriefPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <Suspense fallback={<NewBriefSkeleton />}>
        <NewBrief params={params} />
      </Suspense>
    </div>
  );
}
