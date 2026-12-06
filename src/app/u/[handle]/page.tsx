import {
  ArrowUpRight,
  BriefcaseBusiness,
  GraduationCap,
  Hourglass,
  Laptop,
  MapPin,
  Printer,
  Target,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { Button } from "@/components/ui/button";
import { accountPhoto } from "@/features/auth/photo";
import { isVerifiedPerson } from "@/features/auth/verified";
import { getCachedPortfolio } from "@/features/challenges/cache";
import { PortfolioSkills } from "@/features/challenges/components/portfolio-skills";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import {
  currentJob,
  formatSpan,
  newestFirst,
  totalExperienceMonths,
} from "@/features/settings/background";
import { PublicBackground } from "@/features/settings/components/background/background-sections";
import { OrgLogo } from "@/features/settings/components/background/org-logo";
import { coverUrl } from "@/features/settings/cover";
import { profileLinks } from "@/features/settings/links";
import {
  experienceLevelLabels,
  noticeSummary,
  siteConfig,
  workModeLabels,
} from "@/lib/constants";

type PortfolioPageProps = PageProps<"/u/[handle]">;

export async function generateMetadata({
  params,
}: PortfolioPageProps): Promise<Metadata> {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) return { title: "Profile not found" };

  const verified = portfolio.skillScores.length;
  return {
    title: `${portfolio.name} · verified skills`,
    description: `${portfolio.seekerProfile?.headline ?? "Job seeker"} with ${verified} verified skill${verified === 1 ? "" : "s"} on ${siteConfig.name}.`,
    alternates: { canonical: `/u/${portfolio.handle}` },
  };
}

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

async function Portfolio({ params }: Pick<PortfolioPageProps, "params">) {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) notFound();

  // The current job and years of experience are worked out against today.
  await connection();
  const photo = await accountPhoto(portfolio.clerkId);
  const profile = portfolio.seekerProfile;
  const scores = portfolio.skillScores;
  const experience = profile?.experience ?? [];
  const job = currentJob(experience);
  const school = newestFirst(profile?.education ?? [])[0] ?? null;
  const worked = totalExperienceMonths(experience);
  const cover = coverUrl(portfolio.id, profile?.coverUpdatedAt);
  const links = profileLinks(profile);
  const roles = profile?.preferredRoles ?? [];
  const facts = [
    { icon: MapPin, text: profile?.location },
    {
      icon: BriefcaseBusiness,
      text: profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    },
    { icon: Laptop, text: profile?.workMode && workModeLabels[profile.workMode] },
    {
      icon: Hourglass,
      text: profile?.noticePeriod && noticeSummary(profile.noticePeriod),
    },
  ].filter((fact): fact is { icon: typeof MapPin; text: string } => Boolean(fact.text));
  const numbers = [
    { label: "Verified skills", value: scores.length },
    { label: "Best score", value: scores[0]?.score ?? "—" },
    { label: "Challenges graded", value: portfolio.evaluatedCount },
    {
      label: "Work experience",
      // Keeps each number with its unit, so a wrap falls between "2 yrs" and "1 mo".
      value: worked ? formatSpan(worked).replace(/ (?=yrs?|mos?)/g, "\u00a0") : "—",
    },
  ];
  const hasStory =
    Boolean(profile?.bio) ||
    experience.length > 0 ||
    (profile?.education.length ?? 0) > 0 ||
    (profile?.projects.length ?? 0) > 0;

  return (
    <article className="space-y-5">
      <header className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="relative h-36 bg-brand sm:h-52">
          {cover ? (
            <Image
              src={cover}
              alt=""
              fill
              unoptimized
              priority
              sizes="(min-width: 1024px) 80rem, 100vw"
              className="object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgb(255_255_255/0.35),transparent_55%)]"
            />
          )}
        </div>

        <div className="px-5 pb-6 sm:px-8 sm:pb-7">
          <div className="flex items-end justify-between gap-4">
            <span className="relative -mt-14 grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-4xl font-bold text-white shadow-soft ring-4 ring-card sm:-mt-16 sm:size-32">
              {photo ? (
                <Image src={photo} alt="" fill sizes="128px" className="object-cover" />
              ) : (
                portfolio.name.trim().charAt(0).toUpperCase()
              )}
            </span>
            <Button asChild variant="outline" className="h-10 px-4 text-sm">
              <Link href={`/u/${portfolio.handle}/cv`}>
                <Printer aria-hidden />
                Printable CV
              </Link>
            </Button>
          </div>

          <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-10">
            <div className="min-w-0">
              <h1 className="mt-4 flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                {portfolio.name}
                {isVerifiedPerson(portfolio.emailVerified, scores.length, profile) && (
                  <VerifiedTick className="size-7 sm:size-8" />
                )}
              </h1>
              {profile?.headline && (
                <p className="mt-1 text-lg text-pretty text-muted-foreground">
                  {profile.headline}
                </p>
              )}
              {!job && profile?.currentPosition && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile.currentPosition}
                </p>
              )}
            </div>

            {(job || school) && (
              <ul className="mt-4 flex flex-col gap-3 text-sm xl:row-span-3 xl:mt-5 xl:w-64">
                {job && (
                  <li className="flex min-w-0 items-center gap-2.5">
                    <OrgLogo domain={job.domain} className="size-10 rounded-xl">
                      <CompanyMark
                        name={job.company}
                        shape="tile"
                        className="size-10 rounded-xl text-base"
                      />
                    </OrgLogo>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{job.company}</span>
                      <span className="block truncate text-muted-foreground">
                        {job.title}
                      </span>
                    </span>
                  </li>
                )}
                {school && (
                  <li className="flex min-w-0 items-center gap-2.5">
                    <OrgLogo domain={school.domain} className="size-10 rounded-xl">
                      <span
                        aria-hidden
                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"
                      >
                        <GraduationCap className="size-4" />
                      </span>
                    </OrgLogo>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        {school.school}
                      </span>
                      <span className="block truncate text-muted-foreground">
                        {[school.degree, school.field].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </li>
                )}
              </ul>
            )}

            {facts.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground xl:col-start-1">
                {facts.map(({ icon: Icon, text }) => (
                  <li key={text} className="inline-flex items-center gap-1.5">
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {text}
                  </li>
                ))}
              </ul>
            )}

            {links.length > 0 && (
              <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm xl:col-start-1">
                {links.map((link) => (
                  <li key={link.label} className="flex">
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tap-target inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {link.label}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {roles.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-accent/60 px-4 py-3 text-sm">
              <Target className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="font-semibold">Open to</span>
              {roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-card px-2.5 py-0.5 font-medium shadow-soft"
                >
                  {role}
                </span>
              ))}
            </div>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
            {numbers.map((number, index) => (
              <div
                key={number.label}
                className={`flex min-w-0 flex-col-reverse justify-end px-3 sm:px-6 ${
                  index === 0
                    ? "pl-0 sm:pl-0"
                    : `border-l border-border ${index === 2 ? "max-sm:border-l-0 max-sm:pl-0" : ""}`
                }`}
              >
                <dt className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                  {number.label}
                </dt>
                <dd className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                  {number.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Skills first on a phone, beside the story on a wide screen, where
          they stay in view while the story scrolls. */}
      <div
        className={
          hasStory
            ? "grid gap-5 *:min-w-0 lg:grid-cols-[minmax(0,1fr)_24rem]"
            : "grid gap-5"
        }
      >
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:self-start">
          <PortfolioSkills scores={scores} claimed={profile?.skills ?? []} />
          <p className="px-1 text-xs leading-relaxed text-muted-foreground">
            Scores come from timed work samples graded against a rubric, then defended in
            an explain-your-code round. Companies on {siteConfig.name} see the same
            numbers.
          </p>
        </aside>

        {hasStory && (
          <div className="space-y-5 lg:col-start-1 lg:row-start-1">
            {profile?.bio && (
              <section aria-labelledby="about-heading" className={card}>
                <h2 id="about-heading" className="text-lg font-bold tracking-tight">
                  About
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-pretty whitespace-pre-line">
                  {profile.bio}
                </p>
              </section>
            )}
            {profile && (
              <Suspense fallback={null}>
                <PublicBackground
                  userId={portfolio.id}
                  experience={profile.experience}
                  education={profile.education}
                  projects={profile.projects}
                />
              </Suspense>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function PortfolioPage({ params }: PortfolioPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Portfolio params={params} />
    </Suspense>
  );
}
