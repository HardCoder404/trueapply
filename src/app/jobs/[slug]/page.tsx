import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Banknote,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  Globe,
  MapPin,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { auth } from "@clerk/nextjs/server";

import { ResponseBadge } from "@/features/applications/components/response-badge";
import {
  companyResponseStats,
  getApplication,
  jobSkillScore,
} from "@/features/applications/queries";
import { getCurrentUser } from "@/features/auth/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCachedJob } from "@/features/jobs/cache";
import { CompanyLogo } from "@/features/companies/components/company-logo";
import {
  ActionsSkeleton,
  JobSkeleton,
} from "@/features/jobs/components/job-page-skeleton";
import { RealityBadge } from "@/features/jobs/components/reality-badge";
import { verdictFor, verdictLabels } from "@/features/jobs/reality-score";
import { RealityBreakdown } from "@/features/jobs/components/reality-breakdown";
import type { JobWithCompany } from "@/features/jobs/types";
import {
  employmentTypeLabels,
  siteConfig,
  siteUrl,
  workplaceLabels,
} from "@/lib/constants";
import { jsonLd } from "@/lib/json-ld";
import {
  daysBetween,
  experienceRange,
  formatDate,
  formatSalaryRange,
} from "@/lib/format";
import { cn } from "@/lib/utils";

type JobPageProps = PageProps<"/jobs/[slug]">;

export async function generateMetadata({ params }: JobPageProps): Promise<Metadata> {
  const job = await getCachedJob((await params).slug);
  if (!job) return { title: "Role not found" };

  const title = `${job.title} at ${job.company.name}`;
  const description = `${formatSalaryRange(job.salaryMin, job.salaryMax)} · ${job.location}${job.remote ? " · Remote" : ""}. ${job.description.slice(0, 140).trim()}…`;

  return {
    title,
    description,
    alternates: { canonical: `/jobs/${job.slug}` },
    openGraph: { title, description, type: "article" },
  };
}

function jobPostingJsonLd(job: JobWithCompany) {
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: (job.publishedAt ?? job.createdAt).toISOString(),
    validThrough: job.deadline.toISOString(),
    employmentType: {
      full_time: "FULL_TIME",
      part_time: "PART_TIME",
      internship: "INTERN",
      contract: "CONTRACTOR",
      freelance: "CONTRACTOR",
    }[job.employmentType],
    identifier: { "@type": "PropertyValue", name: siteConfig.name, value: job.id },
    url: `${siteUrl}/jobs/${job.slug}`,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company.name,
      ...(job.company.domain && { sameAs: `https://${job.company.domain}` }),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location,
        addressCountry: "IN",
      },
    },
    ...(job.remote && { jobLocationType: "TELECOMMUTE" }),
    baseSalary: {
      "@type": "MonetaryAmount",
      currency: "INR",
      value: {
        "@type": "QuantitativeValue",
        minValue: job.salaryMin,
        maxValue: job.salaryMax,
        unitText: "YEAR",
      },
    },
    skills: job.skills.join(", "),
  };
}

// The three request-bound pieces stream in separately so the listing itself
// is served from cache and paints at once.
async function CompanyResponse({ companyId }: { companyId: string }) {
  await connection();
  const stats = (await companyResponseStats([companyId])).get(companyId);
  return <ResponseBadge stats={stats} />;
}

async function DaysLeft({ deadline }: { deadline: Date }) {
  await connection();
  return (
    <span className="font-normal text-muted-foreground">
      {" "}
      · {daysBetween(new Date(), deadline)} days left
    </span>
  );
}

// "northwindlabs.com" from "https://www.northwindlabs.com/".
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// The signed-in seeker, or null for visitors, recruiters and admins.
async function currentSeeker() {
  await connection();
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  return account?.role === "seeker" ? account : null;
}

// Sits with the badges under the title, so it is the first thing a returning
// applicant sees.
async function AppliedBadge({ jobId }: { jobId: string }) {
  const seeker = await currentSeeker();
  const application = seeker ? await getApplication(jobId, seeker.id) : null;
  if (!application) return null;
  return (
    <Badge variant="brand" className="h-7 gap-1.5 px-3 [&>svg]:size-3.5!">
      <CircleCheck aria-hidden />
      Applied {formatDate(application.appliedAt)}
    </Badge>
  );
}

// The next step for whoever is looking: track an application already sent,
// apply once a challenge is graded, or start the challenges.
async function JobActions({ job }: { job: JobWithCompany }) {
  const seeker = await currentSeeker();
  const [application, progress] = seeker
    ? await Promise.all([
        getApplication(job.id, seeker.id),
        jobSkillScore(job.id, seeker.id),
      ])
    : [null, null];

  if (application) {
    return (
      <Button asChild size="lg" className="h-11 w-full px-6 lg:w-auto">
        <Link href="/seeker/applications">Track your application</Link>
      </Button>
    );
  }
  if (progress?.complete) {
    return (
      <>
        <Button asChild size="lg" className="h-11 w-full px-6 lg:w-auto">
          <Link href={`/jobs/${job.slug}/apply`}>Apply with your score</Link>
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">
          All {progress.required} challenges done. Your score: {progress.score}/100.
        </p>
      </>
    );
  }
  if (progress?.score != null) {
    const done = progress.required - progress.remaining;
    return (
      <>
        <Button asChild size="lg" className="h-11 w-full px-6 lg:w-auto">
          <Link href={`/jobs/${job.slug}/challenges`}>Continue the challenges</Link>
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">
          {done} of {progress.required} done. Finish them all to apply.
        </p>
      </>
    );
  }
  return (
    <>
      <Button asChild size="lg" className="h-11 w-full px-6 lg:w-auto">
        <Link href={`/jobs/${job.slug}/challenges`}>Take the challenges</Link>
      </Button>
      <p className="mt-2 text-xs text-muted-foreground">
        Graded on the spot. Finish them all to apply.
      </p>
    </>
  );
}

const panel =
  "rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]";

export default function JobPage({ params }: JobPageProps) {
  return (
    <Suspense fallback={<JobSkeleton />}>
      <JobDetail params={params} />
    </Suspense>
  );
}

function Fact({
  icon: Icon,
  label,
  children,
  className,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-3", className)}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold">{children}</dd>
      </div>
    </div>
  );
}

function VerifiedTick({ className }: { className?: string }) {
  return (
    <>
      <BadgeCheck
        className={cn("shrink-0 fill-[#1d9bf0] text-white", className)}
        aria-hidden
      />
      <span className="sr-only">Verified domain</span>
    </>
  );
}

const steps = [
  {
    title: "Take the challenges",
    body: "Short, timed work samples on the skills above, graded the moment you submit. Do all of them.",
  },
  {
    title: "Apply with your score",
    body: "The company sees what you built, next to your profile.",
  },
  {
    title: "Track every stage",
    body: "Each move the company makes shows up in your applications.",
  },
];

async function JobDetail({ params }: Pick<JobPageProps, "params">) {
  const job = await getCachedJob((await params).slug);
  if (!job) notFound();

  const verdict = verdictFor(job.realityScore);
  const { company } = job;

  return (
    <article className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(jobPostingJsonLd(job)) }}
      />

      <nav aria-label="Breadcrumb">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <li className="shrink-0">
            <Link href="/jobs" className="hover:text-foreground">
              Jobs
            </Link>
          </li>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <li className="shrink-0">
            {company.slug ? (
              <Link href={`/companies/${company.slug}`} className="hover:text-foreground">
                {company.name}
              </Link>
            ) : (
              company.name
            )}
          </li>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <li aria-current="page" className="truncate text-foreground">
            {job.title}
          </li>
        </ol>
      </nav>

      <header className={cn(panel, "p-5 sm:p-7")}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
            <CompanyLogo
              company={company}
              className="size-12 rounded-xl text-lg sm:size-14"
            />
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-[1.75rem]">
                {job.title}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/70 sm:gap-x-2">
                <span className="flex items-center gap-1 font-medium text-foreground">
                  {company.name}
                  {company.verified && <VerifiedTick className="size-5" />}
                </span>
                <span aria-hidden className="hidden sm:inline">
                  ·
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  {job.location}
                </span>
                <span aria-hidden className="hidden sm:inline">
                  ·
                </span>
                <span>Posted {formatDate(job.publishedAt ?? job.createdAt)}</span>
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Suspense fallback={null}>
                  <AppliedBadge jobId={job.id} />
                </Suspense>
                <RealityBadge score={job.realityScore} className="h-7 px-3" />
                <Badge variant="secondary" className="h-7 px-3">
                  {employmentTypeLabels[job.employmentType]}
                </Badge>
                {job.department && (
                  <Badge variant="outline" className="h-7 px-3">
                    {job.department}
                  </Badge>
                )}
                <Suspense fallback={null}>
                  <CompanyResponse companyId={job.companyId} />
                </Suspense>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col lg:items-end lg:text-right">
            <Suspense fallback={<ActionsSkeleton />}>
              <JobActions job={job} />
            </Suspense>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5 lg:grid-cols-4">
          <Fact icon={Banknote} label="Salary">
            {formatSalaryRange(job.salaryMin, job.salaryMax)} a year
          </Fact>
          <Fact icon={CalendarClock} label="Apply by">
            {formatDate(job.deadline)}
            <Suspense fallback={null}>
              <DaysLeft deadline={job.deadline} />
            </Suspense>
          </Fact>
          <Fact icon={Globe} label="Workplace">
            {workplaceLabels[job.workplace]}
          </Fact>
          <Fact icon={Briefcase} label="Experience">
            {experienceRange(job.experienceMin, job.experienceMax)}
            {job.openings > 1 && (
              <span className="font-normal text-muted-foreground">
                {" "}
                · {job.openings} openings
              </span>
            )}
          </Fact>
        </dl>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className={cn(panel, "divide-y divide-border")}>
          <section className="p-5 sm:p-7">
            <h2 className="text-lg font-semibold">About the role</h2>
            <div className="mt-3 space-y-4 text-[15px] leading-relaxed whitespace-pre-line text-foreground/80">
              {job.description}
            </div>
          </section>

          <section className="p-5 sm:p-7">
            <h2 className="text-lg font-semibold">Skills you will be challenged on</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {job.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </section>

          <section className="p-5 sm:p-7">
            <h2 className="text-lg font-semibold">How hiring works here</h2>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3 sm:flex-col">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{step.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className="p-5 sm:p-7">
            <h2 className="text-lg font-semibold">About the company</h2>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <CompanyLogo company={company} className="size-11 rounded-xl text-base" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 font-semibold">
                    <span className="truncate">{company.name}</span>
                    {company.verified && <VerifiedTick className="size-[18px]" />}
                  </p>
                  {company.industry && (
                    <p className="truncate text-sm text-muted-foreground">
                      {company.industry}
                    </p>
                  )}
                </div>
              </div>
              {company.slug && (
                <Button asChild variant="outline" size="sm" className="h-9 px-4">
                  <Link href={`/companies/${company.slug}`}>
                    Company page
                    <ArrowRight data-icon="inline-end" />
                  </Link>
                </Button>
              )}
            </div>

            {company.about && (
              <p className="mt-4 line-clamp-4 text-[15px] leading-relaxed text-foreground/80">
                {company.about}
              </p>
            )}
            {company.hiringProcess.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-semibold">Their rounds after you apply</h3>
                <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-foreground/80">
                  {company.hiringProcess.map((round, index) => (
                    <li key={round.title} className="flex items-center gap-2">
                      {index > 0 && (
                        <ChevronRight
                          className="size-3.5 text-muted-foreground"
                          aria-hidden
                        />
                      )}
                      {round.title}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-4 rounded-xl bg-secondary/60 p-4 sm:grid-cols-4">
              <Fact icon={Globe} label="Website" className="col-span-2 sm:col-span-1">
                {company.website ? (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-primary underline-offset-4 hover:underline"
                  >
                    {hostOf(company.website)}
                  </a>
                ) : (
                  (company.domain ?? "Not shared")
                )}
              </Fact>
              <Fact icon={MapPin} label="Headquarters">
                {company.headquarters ?? "Not shared"}
              </Fact>
              <Fact icon={CalendarClock} label="Founded">
                {company.foundedYear ?? "Not shared"}
              </Fact>
              <Fact icon={Users} label="Team">
                {company.size ? `${company.size} people` : "Not shared"}
              </Fact>
            </dl>

            <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              {company.verified && company.domain
                ? `Domain verified. The recruiter signed up with a ${company.domain} email.`
                : "Domain not verified yet. Check the company yourself before you share anything private."}
            </p>
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24">
          <section className={cn(panel, "p-5 sm:p-6")}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold">Reality Score</h2>
                {verdict && (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {verdictLabels[verdict]}
                  </p>
                )}
              </div>
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {job.realityScore ?? "—"}
                <span className="text-sm font-medium text-muted-foreground">/100</span>
              </p>
            </div>
            {job.realityScore != null && (
              <div
                aria-hidden
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${job.realityScore}%` }}
                />
              </div>
            )}
            <div className="mt-5 border-t border-border pt-5">
              {job.realityBreakdown?.length ? (
                <RealityBreakdown signals={job.realityBreakdown} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  This role has not been scored yet.
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </article>
  );
}
