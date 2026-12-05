import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { appliedJobIds } from "@/features/applications/applied";
import { JobCard } from "@/features/jobs/components/job-card";
import { JobFiltersForm } from "@/features/jobs/components/job-filters";
import { getCachedBoard } from "@/features/jobs/cache";
import { jobFiltersSchema } from "@/features/jobs/schemas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Open roles with a Reality Score",
  description:
    "Every role on TrueApply shows its salary and a Reality Score, so you never apply into a black hole.",
  alternates: { canonical: "/jobs" },
};

type JobsPageProps = PageProps<"/jobs">;

async function JobResults({ searchParams }: Pick<JobsPageProps, "searchParams">) {
  await connection();
  const parsed = jobFiltersSchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  const { jobs, total, page, pages, responses } = await getCachedBoard(filters);
  const applied = await appliedJobIds(jobs.map((job) => job.id));

  return (
    <>
      <JobFiltersForm filters={filters} />

      <p className="mt-12 text-sm font-semibold text-foreground/70" aria-live="polite">
        {total} open role{total === 1 ? "" : "s"}
      </p>

      {jobs.length ? (
        <ul className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => (
            <li key={job.id} className="min-w-0">
              <JobCard
                job={job}
                response={responses[job.companyId]}
                applied={applied.has(job.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 rounded-3xl border border-border bg-card p-12 text-center shadow-soft">
          <p className="text-xl font-bold">Nothing matches those filters.</p>
          <p className="mt-2 text-muted-foreground">
            Try a broader search, or{" "}
            <Link
              href="/jobs"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              clear the filters
            </Link>
            .
          </p>
        </div>
      )}

      {pages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-10 flex items-center justify-between text-sm font-medium"
        >
          <PageLink filters={filters} page={page - 1} disabled={page <= 1}>
            Previous
          </PageLink>
          <span className="text-muted-foreground tabular-nums">
            {page} / {pages}
          </span>
          <PageLink filters={filters} page={page + 1} disabled={page >= pages}>
            Next
          </PageLink>
        </nav>
      )}
    </>
  );
}

function PageLink({
  filters,
  page,
  disabled,
  children,
}: {
  filters: Record<string, string | number | undefined>;
  page: number;
  disabled: boolean;
  children: string;
}) {
  const base = "inline-flex h-11 items-center rounded-full border border-border px-5";
  if (disabled) {
    return <span className={cn(base, "text-muted-foreground/50")}>{children}</span>;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    if (value != null) params.set(key, String(value));
  }
  return (
    <Link
      href={`/jobs?${params}`}
      className={cn(base, "transition-colors hover:bg-secondary")}
    >
      {children}
    </Link>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="mx-auto h-16 max-w-4xl rounded-full bg-muted" />
      <div className="mt-12 h-3 w-24 rounded-full bg-muted" />
      <div className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-96 rounded-3xl border border-border bg-card" />
        ))}
      </div>
    </div>
  );
}

export default function JobsPage({ searchParams }: JobsPageProps) {
  return (
    <>
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Open Roles, <span className="text-gradient-hero">Scored For Realness</span>
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          Salary is always shown. Every listing carries a Reality Score built from signals
          the company cannot fake.
        </p>
      </div>

      <Suspense fallback={<ResultsSkeleton />}>
        <JobResults searchParams={searchParams} />
      </Suspense>
    </>
  );
}
