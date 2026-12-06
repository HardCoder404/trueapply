import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { RecruiterSettingsSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { requireRole } from "@/features/auth/queries";
import { RecruiterSettingsForm } from "@/features/settings/components/recruiter-settings-form";

import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

async function Settings() {
  await connection();
  const account = await requireRole("recruiter");
  if (!account.company) return null;
  return <RecruiterSettingsForm user={account} company={account.company} />;
}

export default function RecruiterSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-8">
      <PageHeader
        eyebrow="Settings"
        title={
          <>
            You and your <span className="text-gradient-hero">company</span>.
          </>
        }
        description="Shown on every role you post. Email and password live in your account menu."
      />
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
        <Suspense fallback={<RecruiterSettingsSkeleton />}>
          <Settings />
        </Suspense>
      </div>
    </div>
  );
}
