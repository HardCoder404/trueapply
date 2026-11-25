import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { auth } from "@clerk/nextjs/server";

import { ResponseBadge } from "@/features/applications/components/response-badge";
import { StageBadge } from "@/features/applications/components/stage-badge";
import { companyResponseStats, getApplication } from "@/features/applications/queries";
import { getCurrentUser } from "@/features/auth/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCachedJob } from "@/features/jobs/cache";
import { RealityBadge } from "@/features/jobs/components/reality-badge";
import { RealityBreakdown } from "@/features/jobs/components/reality-breakdown";
import type { JobWithCompany } from "@/features/jobs/types";
import { siteConfig } from "@/lib/constants";
import { daysBetween, formatDate, formatSalaryRange } from "@/lib/format";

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
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? siteConfig.url;
  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: (job.publishedAt ?? job.createdAt).toISOString(),
    validThrough: job.deadline.toISOString(),
    employmentType: "FULL_TIME",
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
    <span className="text-muted-foreground"> · {daysBetween(new Date(), deadline)}d</span>
  );
}

async function JobActions({ job }: { job: JobWithCompany }) {
  await connection();
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const application =
    account?.role === "seeker" ? await getApplication(job.id, account.id) : null;

  if (application) {
    return (
      <div className="flex min-h-11 flex-wrap items-center gap-3">
        <StageBadge stage={application.status} />
        <Button asChild variant="outline" className="h-11 px-5 text-sm">
          <Link href="/seeker/applications">Track your application</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <Button asChild className="h-11 px-5 text-sm">
        <Link href={`/jobs/${job.slug}/challenges`}>Take the challenges</Link>
      </Button>
      <p className="mt-2 text-xs text-muted-foreground">
        Timed work samples graded on the spot. Apply with the score once one is graded.
      </p>
    </>
  );
}

function ActionsFallback() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="h-11 w-44 rounded-xl bg-muted" />
      <div className="mt-2 h-4 w-72 max-w-full rounded bg-muted" />
    </div>
  );
}

function JobSkeleton() {
  return (
    <div
      aria-hidden
      className="grid gap-10 motion-safe:animate-pulse lg:grid-cols-[1.6fr_1fr]"
    >
      <div>
        <div className="h-4 w-16 rounded bg-muted" />
        <div className="mt-8 h-10 w-3/4 rounded bg-muted" />
        <div className="mt-3 h-5 w-1/2 rounded bg-muted" />
        <div className="mt-8 h-24 rounded-3xl border border-border bg-card shadow-soft" />
        <div className="mt-10 h-3 w-24 rounded bg-muted" />
        <div className="mt-4 space-y-2">
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="h-4 rounded bg-muted"
              style={{ width: `${92 - (i % 3) * 9}%` }}
            />
          ))}
        </div>
        <div className="mt-10 h-3 w-40 rounded bg-muted" />
        <div className="mt-4 flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-7 w-20 rounded-full bg-muted" />
          ))}
        </div>
        <div className="mt-10 h-11 w-44 rounded-xl bg-muted" />
      </div>
      <div className="h-64 rounded-3xl border border-border bg-card shadow-soft" />
    </div>
  );
}

export default function JobPage({ params }: JobPageProps) {
  return (
    <Suspense fallback={<JobSkeleton />}>
      <JobDetail params={params} />
    </Suspense>
  );
}

async function JobDetail({ params }: Pick<JobPageProps, "params">) {
  const job = await getCachedJob((await params).slug);
  if (!job) notFound();

  return (
    <article className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd(job)) }}
      />

      <div>
        <Link
          href="/jobs"
          className="tap-target inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          All roles
        </Link>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              {job.title}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {job.company.name} · {job.location}
              {job.remote && " · Remote friendly"}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <RealityBadge score={job.realityScore} />
            <Suspense fallback={null}>
              <CompanyResponse companyId={job.companyId} />
            </Suspense>
          </div>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Salary
            </dt>
            <dd className="mt-1 font-medium">
              {formatSalaryRange(job.salaryMin, job.salaryMax)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Deadline
            </dt>
            <dd className="mt-1 font-medium">
              {formatDate(job.deadline)}
              <Suspense fallback={null}>
                <DaysLeft deadline={job.deadline} />
              </Suspense>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Company domain
            </dt>
            <dd className="mt-1 font-medium">
              {job.company.verified ? "Verified" : "Unverified"}
            </dd>
          </div>
        </dl>

        <section className="mt-10">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            About the role
          </h2>
          <div className="mt-4 space-y-4 text-[15px] leading-relaxed whitespace-pre-line">
            {job.description}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Skills you will be challenged on
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <li key={skill}>
                <Badge variant="outline" className="h-7 px-3 font-normal">
                  {skill}
                </Badge>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10">
          <Suspense fallback={<ActionsFallback />}>
            <JobActions job={job} />
          </Suspense>
        </div>
      </div>

      <aside className="h-fit rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6 lg:sticky lg:top-20">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Reality Score
          </h2>
          <span className="text-3xl font-bold tracking-tight tabular-nums">
            {job.realityScore ?? "—"}
            <span className="text-base text-muted-foreground"> / 100</span>
          </span>
        </div>
        <div className="mt-5">
          {job.realityBreakdown?.length ? (
            <RealityBreakdown signals={job.realityBreakdown} />
          ) : (
            <p className="text-sm text-muted-foreground">
              This role has not been scored yet.
            </p>
          )}
        </div>
      </aside>
    </article>
  );
}
