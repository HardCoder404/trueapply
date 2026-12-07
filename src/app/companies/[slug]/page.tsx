import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getCompanyPage } from "@/features/companies/cache";
import { CompanyProfile } from "@/features/companies/components/company-profile";
import { CompanyProfileSkeleton } from "@/features/companies/components/company-profile-skeleton";

type CompanyPageProps = PageProps<"/companies/[slug]">;

export async function generateMetadata({ params }: CompanyPageProps): Promise<Metadata> {
  const data = await getCompanyPage((await params).slug);
  if (!data) return { title: "Company not found" };
  const { company, roles } = data;
  return {
    title: `${company.name}: jobs and how they hire`,
    description:
      company.tagline ??
      company.about?.slice(0, 160) ??
      `${company.name} on TrueApply, with ${roles.length} open roles.`,
    alternates: { canonical: `/companies/${company.slug}` },
  };
}

async function Company({ params }: Pick<CompanyPageProps, "params">) {
  const data = await getCompanyPage((await params).slug);
  if (!data) notFound();
  return <CompanyProfile data={data} />;
}

export default function CompanyPage({ params }: CompanyPageProps) {
  return (
    <Suspense fallback={<CompanyProfileSkeleton />}>
      <Company params={params} />
    </Suspense>
  );
}
