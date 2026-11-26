import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { ResponseStats } from "@/features/applications/queries";
import { JobCard } from "@/features/jobs/components/job-card";
import type { JobWithCompany } from "@/features/jobs/types";
import { cn } from "@/lib/utils";

export function PopularJobs({
  jobs,
  responses,
}: {
  jobs: JobWithCompany[];
  responses: Record<string, ResponseStats>;
}) {
  if (!jobs.length) return null;

  return (
    <section className="mx-auto w-full max-w-[100rem] px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Popular Jobs
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          Verified companies are hiring now — and you could be their next great hire.
          Every opening below shows its salary and Reality Score up front.
        </p>
      </div>

      <ul className="mx-auto mt-14 grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3 lg:items-start">
        {jobs.map((job, index) => (
          <li key={job.id} className={cn(index === 1 && "lg:-mt-10")}>
            <JobCard
              job={job}
              response={responses[job.companyId]}
              featured={index === 1}
            />
          </li>
        ))}
      </ul>

      <div className="mt-12 flex justify-center">
        <Button asChild variant="outline" size="lg" className="h-12 px-9 text-[15px]">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
