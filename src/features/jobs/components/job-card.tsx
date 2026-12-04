import {
  BadgeCheck,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  MapPin,
  Users,
} from "lucide-react";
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
  if (days === 0) return "Posted today";
  return `Posted ${days} day${days === 1 ? "" : "s"} ago`;
}

export function JobCard({
  job,
  response,
  featured = false,
  tone = "card",
}: {
  job: JobWithCompany;
  response?: ResponseStats;
  featured?: boolean;
  // "ink" is the dark card the landing page puts in the middle of the row.
  tone?: "card" | "ink";
}) {
  const ink = tone === "ink";
  const muted = ink ? "text-white/70" : "text-foreground/70";
  const daysLeft = daysBetween(new Date(), job.deadline);

  const facts = [
    { icon: Briefcase, text: `Closes in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` },
    { icon: Banknote, text: `${formatSalaryRange(job.salaryMin, job.salaryMax)} / year` },
    { icon: CalendarDays, text: postedLabel(job.publishedAt ?? job.createdAt) },
  ];
  if (job.company.size) facts.push({ icon: Users, text: `${job.company.size} people` });
  if (job.company.industry) facts.push({ icon: Building2, text: job.company.industry });

  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-3xl p-6 transition-shadow hover:shadow-lift sm:p-7",
        ink ? "ink-panel ring-1 ring-white/10" : "gradient-ring bg-card",
        featured && "shadow-lift",
      )}
    >
      <div className="flex items-center gap-4">
        <CompanyMark
          name={job.company.name}
          className={cn("size-12 text-lg", ink && "ring-2 ring-white/15")}
        />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-bold">
            <span className="truncate">{job.company.name}</span>
            {job.company.verified && (
              <>
                <BadgeCheck
                  className={cn(
                    "size-5 shrink-0",
                    ink ? "text-[#a78bfa]" : "text-primary",
                  )}
                  aria-hidden
                />
                <span className="sr-only">Verified domain</span>
              </>
            )}
          </p>
          <p className={cn("mt-0.5 flex items-center gap-1 text-[15px]", muted)}>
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
        <RealityBadge
          score={job.realityScore}
          className={cn("h-7 px-3", ink && "border-white/15 bg-white/10 text-white")}
        />
        {job.skills.slice(0, 2).map((skill) => (
          <Badge
            key={skill}
            variant="secondary"
            className={cn("h-7 px-3", ink && "bg-white/10 text-white")}
          >
            {skill}
          </Badge>
        ))}
        <ResponseBadge stats={response} className="h-7 px-3" />
      </div>

      {job.realityScore != null && (
        <div className="mt-4">
          <div className={cn("flex items-center justify-between text-xs", muted)}>
            <span>Reality Score</span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                ink ? "text-white" : "text-foreground",
              )}
            >
              {job.realityScore}/100
            </span>
          </div>
          <div
            aria-hidden
            className={cn(
              "mt-1.5 h-1.5 overflow-hidden rounded-full",
              ink ? "bg-white/15" : "bg-muted",
            )}
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${job.realityScore}%` }}
            />
          </div>
        </div>
      )}

      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
        {facts.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-2 whitespace-nowrap">
            <Icon className={cn("size-4 shrink-0", muted)} />
            {text}
          </li>
        ))}
      </ul>

      <p
        className={cn(
          "mt-5 line-clamp-3 text-[15px] leading-relaxed",
          ink ? "text-white/75" : "text-foreground/75",
        )}
      >
        {job.description}
      </p>

      {/* Above the card's own link, so it goes straight to applying. */}
      <div className="mt-auto pt-7">
        <Link
          href={`/jobs/${job.slug}/apply`}
          aria-label={`Apply to ${job.title} at ${job.company.name}`}
          className={cn(
            buttonVariants({
              variant: featured || ink ? "default" : "outline",
              size: "lg",
            }),
            "relative z-10 w-full",
          )}
        >
          Apply Now
        </Link>
      </div>
    </article>
  );
}
