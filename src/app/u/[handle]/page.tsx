import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { accountPhoto } from "@/features/auth/photo";
import { isVerifiedPerson } from "@/features/auth/verified";
import { getCachedPortfolio } from "@/features/challenges/cache";
import {
  PortfolioAbout,
  PortfolioHero,
  PortfolioJourney,
  PortfolioSkills,
  PortfolioWork,
} from "@/features/portfolio/components/portfolio-view";
import { currentJob, totalExperienceMonths } from "@/features/settings/background";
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

async function Portfolio({ params }: Pick<PortfolioPageProps, "params">) {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) notFound();

  // The current job and years of experience are worked out against today.
  await connection();
  const photo = await accountPhoto(portfolio.clerkId);
  const profile = portfolio.seekerProfile;
  const scores = portfolio.skillScores;
  const experience = profile?.experience ?? [];
  const education = profile?.education ?? [];
  const projects = profile?.projects ?? [];
  const firstName = portfolio.name.trim().split(/\s+/)[0] || portfolio.name;
  const facts = [
    profile?.location,
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    profile?.workMode && workModeLabels[profile.workMode],
    profile?.noticePeriod && noticeSummary(profile.noticePeriod),
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <article className="space-y-14 sm:space-y-16">
      <PortfolioHero
        name={portfolio.name}
        handle={portfolio.handle!}
        photo={photo}
        cover={coverUrl(portfolio.id, profile?.coverUpdatedAt)}
        verified={isVerifiedPerson(portfolio.emailVerified, scores.length, profile)}
        headline={profile?.headline ?? null}
        position={profile?.currentPosition ?? null}
        job={currentJob(experience)}
        facts={facts}
        roles={profile?.preferredRoles ?? []}
        links={profileLinks(profile)}
        scores={scores}
        graded={portfolio.evaluatedCount}
        worked={totalExperienceMonths(experience)}
      />
      {profile?.bio && <PortfolioAbout bio={profile.bio} firstName={firstName} />}
      <PortfolioSkills
        firstName={firstName}
        scores={scores}
        claimed={profile?.skills ?? []}
      />
      {projects.length > 0 && <PortfolioWork userId={portfolio.id} projects={projects} />}
      {(experience.length > 0 || education.length > 0) && (
        <PortfolioJourney experience={experience} education={education} />
      )}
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
