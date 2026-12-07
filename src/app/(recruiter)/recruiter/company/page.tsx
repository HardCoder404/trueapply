import { ArrowUpRight, CheckCircle2, PencilLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { recruiterCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import { getCompanyPage } from "@/features/companies/cache";
import { CompanyImagePicker } from "@/features/companies/components/company-image-picker";
import { CompanyProfile } from "@/features/companies/components/company-profile";
import { CompanyProfileSkeleton } from "@/features/companies/components/company-profile-skeleton";

export const metadata: Metadata = {
  title: "Company",
  robots: { index: false },
};

type CompanyPageProps = PageProps<"/recruiter/company">;

// How complete the page is, as a ring with the number inside.
function Ring({ percent }: { percent: number }) {
  const length = 2 * Math.PI * 16;
  return (
    <span className="relative grid size-14 shrink-0 place-items-center">
      <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90">
        <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3" className="stroke-secondary" />
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * length} ${length}`}
          className="stroke-primary"
        />
      </svg>
      <span className="text-sm font-bold">
        {percent}
        <span className="sr-only">% complete</span>
        <span aria-hidden className="text-[10px]">%</span>
      </span>
    </span>
  );
}

async function OwnCompany({ searchParams }: Pick<CompanyPageProps, "searchParams">) {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  const data = company?.slug ? await getCompanyPage(company.slug) : null;
  if (!company || !data) return null;
  const completion = recruiterCompletion(company);
  const saved = (await searchParams).saved === "1";

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-4">
          <Ring percent={completion.percent} />
          <div className="min-w-0">
            <p className="font-semibold">
              {saved ? (
                <span className="inline-flex items-center gap-1.5 text-success-foreground">
                  <CheckCircle2 className="size-4" aria-hidden />
                  Saved. This is what candidates see.
                </span>
              ) : (
                "Your company page, as candidates see it"
              )}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {completion.missing.length
                ? `Still to add: ${completion.missing.join(", ")}`
                : "Every part is filled in."}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href={`/companies/${company.slug}`} target="_blank">
              Public page
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild className="h-11 px-5">
            <Link href="/recruiter/company/edit">
              <PencilLine data-icon="inline-start" />
              Edit company profile
            </Link>
          </Button>
        </div>
      </section>

      <CompanyProfile
        data={data}
        editHref="/recruiter/company/edit"
        logoControls={
          <CompanyImagePicker
            kind="logo"
            hasImage={Boolean(company.logoUpdatedAt)}
            className="absolute -right-2 -bottom-2"
          />
        }
        coverControls={
          <CompanyImagePicker
            kind="cover"
            hasImage={Boolean(company.coverUpdatedAt)}
            className="absolute top-3 right-3 z-10 sm:top-4 sm:right-4"
          />
        }
      />
    </div>
  );
}

export default function RecruiterCompanyPage({ searchParams }: CompanyPageProps) {
  return (
    <Suspense fallback={<CompanyProfileSkeleton />}>
      <OwnCompany searchParams={searchParams} />
    </Suspense>
  );
}
