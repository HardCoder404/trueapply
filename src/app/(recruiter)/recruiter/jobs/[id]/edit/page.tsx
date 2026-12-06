import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { requireRole } from "@/features/auth/queries";
import { JobForm } from "@/features/jobs/components/job-form";
import { getCompanyJob } from "@/features/jobs/queries";
import { savedKey } from "@/lib/saved-key";

import { PageHeader } from "@/components/layout/page-header";
import { ScoreTips } from "../../../_components/score-tips";

export const metadata: Metadata = {
  title: "Edit role",
  robots: { index: false },
};

type EditJobPageProps = PageProps<"/recruiter/jobs/[id]/edit">;

async function EditJobForm({ params }: Pick<EditJobPageProps, "params">) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job || job.status === "archived") notFound();

  return <JobForm key={savedKey(job)} job={job} />;
}

export default function EditJobPage({ params }: EditJobPageProps) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Edit role"
        title={
          <>
            Update the <span className="text-gradient-hero">posting</span>.
          </>
        }
        description="Open roles are rescored when you save."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
          <Suspense fallback={null}>
            <EditJobForm params={params} />
          </Suspense>
        </div>
        <ScoreTips />
      </div>
    </div>
  );
}
