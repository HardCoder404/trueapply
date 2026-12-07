import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CircleCheck,
  Eye,
  CalendarDays,
  Hourglass,
  MapPin,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { ResponseBadge } from "@/features/applications/components/response-badge";
import type { ResponseStats } from "@/features/applications/queries";
import { CompanyLogo } from "@/features/companies/components/company-logo";
import { workplaceLabels } from "@/lib/constants";
import { daysBetween, daysSince, formatSalaryRange } from "@/lib/format";
import { cn } from "@/lib/utils";

import { verdictFor, verdictLabels } from "../reality-score";
import type { JobWithCompany } from "../types";

function postedLabel(date: Date) {
  const days = daysSince(date);
  if (days === 0) return "Posted today";
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

// The way into the role. It opens the role's page, where the summary and
// the challenges are. It says "View role", not "Apply", because applying
// starts with the challenges on that page. Outlined at rest; on
// hover the brand colour fills it, a sheen crosses it and an arrow slides
// in. The filled version is for the featured card. Motion is left out for
// people who ask their system for less of it.
function ViewButton({
  href,
  label,
  filled,
}: {
  href: string;
  label: string;
  filled: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "group/apply relative z-10 flex h-10 w-full items-center justify-center gap-2 overflow-hidden rounded-full text-sm font-semibold transition-[box-shadow,transform,color] duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.98]",
        filled
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "border border-primary/30 bg-card text-primary hover:border-primary hover:text-primary-foreground focus-visible:text-primary-foreground",
      )}
    >
      {!filled && (
        <span
          aria-hidden
          className="absolute inset-0 bg-primary opacity-0 transition-opacity duration-300 group-hover/apply:opacity-100 group-focus-visible/apply:opacity-100"
        />
      )}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1/3 -translate-x-full -skew-x-12 bg-linear-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover/apply:opacity-100 motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/apply:translate-x-[350%]"
      />
      <span className="relative">View role</span>
      <ArrowRight
        aria-hidden
        className="relative -ml-6 size-4 opacity-0 transition-[margin,opacity] duration-300 group-hover/apply:ml-0 group-hover/apply:opacity-100 group-focus-visible/apply:ml-0 group-focus-visible/apply:opacity-100"
      />
    </Link>
  );
}

// Shown instead of Apply once the seeker has applied. A plain status, not a
// button: it sits above the card's link so a click on it goes nowhere.
function AppliedStatus({ ink }: { ink: boolean }) {
  return (
    <p
      className={cn(
        "relative z-10 flex h-10 w-full cursor-default items-center justify-center gap-2 rounded-full text-sm font-semibold",
        ink ? "bg-white/10 text-white/80" : "bg-secondary text-foreground/70",
      )}
    >
      <CircleCheck className="size-4" aria-hidden />
      Applied
    </p>
  );
}

function ExampleStatus({ ink }: { ink: boolean }) {
  return (
    <p
      className={cn(
        "flex h-10 w-full cursor-default items-center justify-center gap-2 rounded-full border border-dashed text-sm font-semibold select-none",
        ink ? "border-white/25 text-white/70" : "border-border text-muted-foreground",
      )}
    >
      <Eye className="size-4" aria-hidden />
      Example listing, to read only
    </p>
  );
}

function Fact({
  icon: Icon,
  text,
  ink,
}: {
  icon: LucideIcon;
  text: string;
  ink: boolean;
}) {
  return (
    <li className="flex min-w-0 items-center gap-2">
      <Icon
        className={cn("size-4 shrink-0", ink ? "text-white/60" : "text-muted-foreground")}
        aria-hidden
      />
      <span className="line-clamp-2 leading-snug">{text}</span>
    </li>
  );
}

export function JobCard({
  job,
  response,
  featured = false,
  applied = false,
  tone = "card",
  sample = false,
}: {
  job: JobWithCompany;
  response?: ResponseStats;
  featured?: boolean;
  applied?: boolean;
  // "ink" is the dark card the landing page puts in the middle of the row.
  tone?: "card" | "ink";
  // A made-up listing the landing page shows while fewer than three real
  // roles are open. It is there to be read: nothing on it can be clicked.
  sample?: boolean;
}) {
  const href = `/jobs/${job.slug}`;
  const ink = tone === "ink";
  const muted = ink ? "text-white/70" : "text-foreground/70";
  const daysLeft = daysBetween(new Date(), job.deadline);
  const verdict = verdictFor(job.realityScore);

  const facts = [
    { icon: Hourglass, text: `${daysLeft} day${daysLeft === 1 ? "" : "s"} left` },
    { icon: CalendarDays, text: postedLabel(job.publishedAt ?? job.createdAt) },
  ];
  if (job.company.size) facts.push({ icon: Users, text: `${job.company.size} people` });
  if (job.company.industry) facts.push({ icon: Building2, text: job.company.industry });

  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-2xl p-5",
        ink
          ? "ink-panel ring-1 ring-white/10"
          : "border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]",
        featured && "shadow-lift",
      )}
    >
      <div className="flex items-start gap-3">
        <CompanyLogo
          company={job.company}
          className={cn("size-10 rounded-xl text-sm", ink && "ring-1 ring-white/20")}
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-sm font-semibold">
            <span className="truncate">{job.company.name}</span>
            {sample && (
              <span
                className={cn(
                  "ml-1 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  ink
                    ? "bg-white/10 text-white/80"
                    : "bg-warning text-warning-foreground",
                )}
              >
                Example
              </span>
            )}
            {job.company.verified && (
              <>
                <BadgeCheck
                  className="size-[22px] shrink-0 fill-[#1d9bf0] text-white"
                  aria-hidden
                />
                <span className="sr-only">Verified domain</span>
              </>
            )}
          </p>
          <p className={cn("mt-0.5 flex items-center gap-1 text-xs", muted)}>
            <MapPin className="size-3 shrink-0" aria-hidden />
            <span className="truncate">
              {job.location}
              <span className="min-[360px]:hidden">
                {job.workplace === "remote" && /remote/i.test(job.location)
                  ? null
                  : ` · ${workplaceLabels[job.workplace]}`}
              </span>
            </span>
          </p>
        </div>
        <span
          className={cn(
            "hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap min-[360px]:inline-block",
            job.workplace !== "on_site"
              ? ink
                ? "bg-[#a78bfa]/20 text-[#ddd6fe]"
                : "bg-primary/10 text-primary"
              : ink
                ? "bg-white/10 text-white/80"
                : "bg-secondary text-muted-foreground",
          )}
        >
          {workplaceLabels[job.workplace]}
        </span>
      </div>

      <h2 className="mt-4 text-base leading-snug font-semibold">
        {sample ? (
          job.title
        ) : (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl">
            {job.title}
          </Link>
        )}
      </h2>
      <p className="mt-1 flex items-baseline gap-1 text-sm">
        <span
          className={cn(
            "font-semibold tabular-nums",
            ink ? "text-white" : "text-foreground",
          )}
        >
          {formatSalaryRange(job.salaryMin, job.salaryMax)}
        </span>
        <span className={muted}>a year</span>
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {verdict == null && (
          <Badge variant="secondary" className="h-6 px-2.5 text-xs text-muted-foreground">
            Unscored
          </Badge>
        )}
        {job.skills.slice(0, 3).map((skill) => (
          <Badge
            key={skill}
            variant="secondary"
            className={cn("h-6 px-2.5 text-xs", ink && "bg-white/10 text-white")}
          >
            {skill}
          </Badge>
        ))}
        <ResponseBadge stats={response} className="h-6 px-2.5 text-xs" />
      </div>

      {verdict && job.realityScore != null && (
        <div
          className={cn(
            "mt-4 rounded-xl px-3 py-2.5",
            ink ? "bg-white/[0.06] ring-1 ring-white/10" : "bg-secondary/60",
          )}
        >
          <div className="flex items-center justify-between gap-3 text-xs">
            <span
              className={cn(
                "flex flex-wrap items-center gap-x-2 gap-y-1 font-medium",
                muted,
              )}
            >
              Reality Score
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-medium whitespace-nowrap",
                  ink
                    ? "bg-white/10 text-white"
                    : "bg-card text-foreground ring-1 ring-border",
                )}
              >
                {verdictLabels[verdict]}
              </span>
            </span>
            <span className="shrink-0 font-bold tabular-nums">
              {job.realityScore}
              <span className={cn("font-medium", muted)}>/100</span>
            </span>
          </div>
          <div
            aria-hidden
            className={cn(
              "mt-2 h-1 overflow-hidden rounded-full",
              ink ? "bg-white/15" : "bg-card",
            )}
          >
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${job.realityScore}%` }}
            />
          </div>
        </div>
      )}

      <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 text-sm min-[360px]:grid-cols-2">
        {facts.map((fact) => (
          <Fact key={fact.text} {...fact} ink={ink} />
        ))}
      </ul>

      <p
        className={cn(
          "mt-3 line-clamp-2 text-sm leading-relaxed",
          ink ? "text-white/75" : "text-foreground/75",
        )}
      >
        {job.description}
      </p>

      <div className="mt-auto pt-4">
        {sample ? (
          <ExampleStatus ink={ink} />
        ) : applied ? (
          <AppliedStatus ink={ink} />
        ) : (
          <ViewButton
            href={href}
            label={`View ${job.title} at ${job.company.name}`}
            filled={featured || ink}
          />
        )}
      </div>
    </article>
  );
}
