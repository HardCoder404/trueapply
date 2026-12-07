import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { TalentSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { CandidateCard } from "@/features/talent/components/candidate-card";
import { TalentFiltersForm } from "@/features/talent/components/talent-filters";
import { listTalent } from "@/features/talent/queries";
import { talentFiltersSchema } from "@/features/talent/schemas";

import { PageHeader } from "@/components/layout/page-header";
import { talentRef } from "@/features/talent/ref";

export const metadata: Metadata = {
  title: "Talent pool",
  robots: { index: false },
};

type TalentPageProps = PageProps<"/recruiter/talent">;

function pageHref(params: Record<string, string | number | undefined>, page: number) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "" && key !== "page") query.set(key, String(value));
  }
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return `/recruiter/talent${qs ? `?${qs}` : ""}`;
}

async function Talent({ searchParams }: Pick<TalentPageProps, "searchParams">) {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  if (!company) return null;

  const parsed = talentFiltersSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const { items, hasMore, page } = await listTalent(filters, company.id);

  return (
    <div className="space-y-6">
      <TalentFiltersForm filters={filters} />
      {items.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          No candidates match. Only seekers with at least one graded challenge appear
          here, so loosen the score or skill filter.
        </p>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((candidate) => (
              <li key={candidate.id}>
                <CandidateCard
                  candidate={candidate}
                  reference={talentRef(company.id, candidate.id)}
                />
              </li>
            ))}
          </ul>
          {(page > 1 || hasMore) && (
            <nav aria-label="Pages" className="flex items-center justify-between">
              {page > 1 ? (
                <Button asChild variant="outline" className="h-11 px-5">
                  <Link href={pageHref(filters, page - 1)}>Previous</Link>
                </Button>
              ) : (
                <span />
              )}
              {hasMore && (
                <Button asChild variant="outline" className="h-11 px-5">
                  <Link href={pageHref(filters, page + 1)}>Next</Link>
                </Button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default function TalentPage({ searchParams }: TalentPageProps) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Talent pool"
        title={
          <>
            Proven candidates, <span className="text-gradient-hero">names hidden</span>.
          </>
        }
        description="Everyone here passed a graded challenge. You see scores, level and what they want next. Their name appears only when they accept your invitation."
      />
      <Suspense fallback={<TalentSkeleton />}>
        <Talent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
