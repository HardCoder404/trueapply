import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { accountPhoto } from "@/features/auth/photo";
import { isVerifiedPerson } from "@/features/auth/verified";
import { getCachedPortfolio } from "@/features/challenges/cache";
import { PortfolioSkeleton } from "@/features/portfolio/components/portfolio-skeleton";
import { PortfolioBento } from "@/features/portfolio/components/portfolio-view";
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
  const facts = [
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    profile?.workMode && workModeLabels[profile.workMode],
    profile?.noticePeriod && noticeSummary(profile.noticePeriod),
  ].filter((fact): fact is string => Boolean(fact));

  return (
    <PortfolioBento
      userId={portfolio.id}
      name={portfolio.name}
      handle={portfolio.handle!}
      photo={photo}
      cover={coverUrl(portfolio.id, profile?.coverUpdatedAt)}
      verified={isVerifiedPerson(portfolio.emailVerified, scores.length, profile)}
      headline={profile?.headline ?? null}
      position={profile?.currentPosition ?? null}
      location={profile?.location ?? null}
      facts={facts}
      roles={profile?.preferredRoles ?? []}
      links={profileLinks(profile)}
      bio={profile?.bio ?? null}
      scores={scores}
      claimed={profile?.skills ?? []}
      graded={portfolio.evaluatedCount}
      experience={experience}
      education={education}
      projects={projects}
      job={currentJob(experience)}
      worked={totalExperienceMonths(experience)}
    />
  );
}

export default function PortfolioPage({ params }: PortfolioPageProps) {
  return (
    <Suspense fallback={<PortfolioSkeleton />}>
      <Portfolio params={params} />
    </Suspense>
  );
}
