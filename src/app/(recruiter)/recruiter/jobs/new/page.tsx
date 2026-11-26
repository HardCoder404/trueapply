import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { requireRole } from "@/features/auth/queries";
import { JobForm } from "@/features/jobs/components/job-form";

import { PageHeader } from "@/components/layout/page-header";
import { ScoreTips } from "../../_components/score-tips";

export const metadata: Metadata = {
  title: "Post a role",
  robots: { index: false },
};

async function NewJobForm() {
  await connection();
  await requireRole("recruiter");
  return <JobForm />;
}

export default function NewJobPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="New role"
        title={
          <>
            Post a <span className="text-gradient-hero">real</span> role.
          </>
        }
        description="Salary range is required. On publish, the posting is scored and the breakdown is shown to every candidate."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
          <Suspense fallback={null}>
            <NewJobForm />
          </Suspense>
        </div>
        <ScoreTips />
      </div>
    </div>
  );
}
