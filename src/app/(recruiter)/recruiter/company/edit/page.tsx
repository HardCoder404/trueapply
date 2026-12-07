import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Bone, Loading } from "@/components/ui/skeleton";
import { requireRole } from "@/features/auth/queries";
import { CompanyProfileForm } from "@/features/companies/components/company-profile-form";

export const metadata: Metadata = {
  title: "Edit company page",
  robots: { index: false },
};

async function Form() {
  await connection();
  const account = await requireRole("recruiter");
  if (!account.company) return null;
  return <CompanyProfileForm company={account.company} />;
}

function FormSkeleton() {
  const heights = ["h-[26rem]", "h-[26rem]", "h-80", "h-80", "h-72", "h-72", "h-56", "h-56"];
  return (
    <Loading className="grid gap-5 xl:grid-cols-2">
      {heights.map((height, index) => (
        <Bone key={index} className={`${height} rounded-3xl`} />
      ))}
    </Loading>
  );
}

export default function EditCompanyPage() {
  return (
    <div className="space-y-8">
      <Link
        href="/recruiter/company"
        className="tap-target inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Company page
      </Link>
      <PageHeader
        eyebrow="Company page"
        title={
          <>
            Tell candidates who you <span className="text-gradient-hero">are</span>.
          </>
        }
        description="Everything here shows on your public company page and beside every role you post."
      />
      <Suspense fallback={<FormSkeleton />}>
        <Form />
      </Suspense>
    </div>
  );
}
