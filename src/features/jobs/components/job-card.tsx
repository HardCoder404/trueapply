import { Banknote, Briefcase, MapPin } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { ResponseBadge } from "@/features/applications/components/response-badge";
import type { ResponseStats } from "@/features/applications/queries";
import { daysBetween, daysSince, formatSalaryRange } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { JobWithCompany } from "../types";
import { CompanyMark } from "./company-mark";
import { RealityBadge } from "./reality-badge";

function postedLabel(date: Date) {
  const days = daysSince(date);
  if (days === 0) return "Today";
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export function JobCard({
  job,
  response,
  featured = false,
}: {
  job: JobWithCompany;
  response?: ResponseStats;
  featured?: boolean;
}) {
  const daysLeft = daysBetween(new Date(), job.deadline);

  return (
    <article
      className={cn(
        "gradient-ring relative flex h-full flex-col rounded-3xl bg-card p-6 transition-shadow hover:shadow-lift sm:p-7",
        featured && "shadow-lift",
      )}
    >
      <div className="flex items-center gap-4">
        <CompanyMark name={job.company.name} className="size-12 text-lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{job.company.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[15px] text-foreground/70">
            <MapPin className="size-4 shrink-0" />
            <span className="truncate">
              {job.location}
              {job.remote && " · Remote"}
            </span>
          </p>
        </div>
      </div>

      <h2 className="mt-5 text-lg font-bold">
        <Link href={`/jobs/${job.slug}`} className="after:absolute after:inset-0">
          {job.title}
        </Link>
      </h2>

      <div className="mt-3 flex flex-wrap gap-2">
        <RealityBadge score={job.realityScore} className="h-7 px-3" />
        {job.skills.slice(0, 2).map((skill) => (
          <Badge key={skill} variant="secondary" className="h-7 px-3">
            {skill}
          </Badge>
        ))}
        <ResponseBadge stats={response} className="h-7 px-3" />
      </div>

      <ul className="mt-5 space-y-2 text-[15px]">
        <li className="flex items-center gap-2">
          <Briefcase className="size-4 shrink-0 text-foreground/70" />
          Closes in {daysLeft} day{daysLeft === 1 ? "" : "s"}
        </li>
        <li className="flex items-center gap-2">
          <Banknote className="size-4 shrink-0 text-foreground/70" />
          {formatSalaryRange(job.salaryMin, job.salaryMax)} / year
        </li>
      </ul>

      <p className="mt-5 line-clamp-3 text-[15px] leading-relaxed text-foreground/75">
        {job.description}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-4 pt-7">
        <span
          className={buttonVariants({
            variant: featured ? "default" : "outline",
            size: "lg",
          })}
        >
          Apply Now
        </span>
        <span className="text-[15px] text-foreground/70">
          {postedLabel(job.publishedAt ?? job.createdAt)}
        </span>
      </div>
    </article>
  );
}
