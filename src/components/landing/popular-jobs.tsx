import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import type { ResponseStats } from "@/features/applications/queries";
import { JobCard } from "@/features/jobs/components/job-card";
import type { JobWithCompany } from "@/features/jobs/types";
import { cn } from "@/lib/utils";

import { sampleJobs } from "./sample-jobs";

const rowSize = 3;

const quickFilters = [
  { label: "All roles", href: "/jobs" },
  { label: "Remote", href: "/jobs?remote=1" },
  { label: "Frontend", href: "/jobs?q=frontend" },
  { label: "Backend", href: "/jobs?q=backend" },
  { label: "Data", href: "/jobs?q=data" },
  { label: "Design", href: "/jobs?q=design" },
];

export function PopularJobs({
  jobs,
  responses,
  applied,
}: {
  jobs: JobWithCompany[];
  responses: Record<string, ResponseStats>;
  applied: Set<string>;
}) {
  // While fewer than three roles are open, labelled examples fill the row
  // after the real ones, so it never has a hole and still shows what a
  // listing looks like. Examples can be read but not opened.
  const real = jobs.slice(0, rowSize);
  const shown = [
    ...real.map((job) => ({ job, sample: false })),
    ...sampleJobs()
      .slice(0, rowSize - real.length)
      .map((job) => ({ job, sample: true })),
  ];
  const sample = real.length === 0;

  return (
    <section className="mx-auto w-full max-w-[100rem] px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Top-Scoring Open Roles
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          {sample
            ? "No roles are open yet, so here is what a listing looks like: salary and Reality Score up front, before you apply."
            : "The open roles with the strongest Reality Scores right now. Salary and score are shown up front, so you know exactly what you are applying to."}
        </p>
        <nav
          aria-label="Quick filters"
          className="mt-8 flex flex-wrap justify-center gap-2"
        >
          {quickFilters.map((filter) => (
            <Link
              key={filter.label}
              href={filter.href}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {filter.label}
            </Link>
          ))}
        </nav>
      </div>

      <ul className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3 lg:items-start">
        {shown.map(({ job, sample: example }, index) => (
          <li key={job.id} className={cn("min-w-0", index === 1 && "lg:-mt-10")}>
            <JobCard
              job={job}
              response={example ? undefined : responses[job.companyId]}
              featured={index === 1}
              applied={!example && applied.has(job.id)}
              tone={index === 1 ? "ink" : "card"}
              sample={example}
            />
          </li>
        ))}
      </ul>
      {!sample && real.length < rowSize && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Cards marked Example are made up, to show what a listing looks like.
        </p>
      )}

      <div className="mt-12 flex justify-center">
        <Button asChild variant="outline" size="lg" className="h-12 px-9 text-[15px]">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
