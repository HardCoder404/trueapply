import { ArrowUpRight, MapPin, Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Badge } from "@/components/ui/badge";
import { getCachedPortfolio } from "@/features/challenges/cache";
import { SkillScoreList } from "@/features/challenges/components/skill-score-list";
import {
  experienceLevelLabels,
  noticeSummary,
  siteConfig,
  workModeLabels,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { PublicBackground } from "@/features/settings/components/background/background-sections";
import { profileLinks } from "@/features/settings/links";

type PortfolioPageProps = PageProps<"/u/[handle]">;

const label = "h-7 px-3 font-semibold";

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

  const profile = portfolio.seekerProfile;
  const latest = portfolio.skillScores[0];
  const facts = [
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    profile?.workMode && workModeLabels[profile.workMode],
    profile?.noticePeriod && noticeSummary(profile.noticePeriod),
  ].filter((fact): fact is string => Boolean(fact));
  const links = profileLinks(profile);

  return (
    <article className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <div>
        <Badge className={label}>Skill portfolio</Badge>
        <div className="mt-5 flex items-center gap-4">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-xl font-bold text-white shadow-glow sm:size-16 sm:text-2xl"
          >
            {portfolio.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
              {portfolio.name}
              {isVerifiedPerson(
                portfolio.emailVerified,
                portfolio.skillScores.length,
                profile,
              ) && <VerifiedTick className="size-7 sm:size-8" />}
            </h1>
            {profile?.headline && (
              <p className="mt-1 text-lg text-muted-foreground">{profile.headline}</p>
            )}
            {profile?.currentPosition && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {profile.currentPosition}
              </p>
            )}
          </div>
        </div>
        {(profile?.location || facts.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {profile?.location && (
              <Badge variant="secondary" className="h-7 px-3">
                <MapPin data-icon="inline-start" />
                {profile.location}
              </Badge>
            )}
            {facts.map((fact) => (
              <Badge key={fact} variant="secondary" className="h-7 px-3">
                {fact}
              </Badge>
            ))}
          </div>
        )}
        {links.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {links.map((link) => (
              <li key={link.label}>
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

        <section className="mt-10" aria-labelledby="verified-heading">
          <Badge asChild className={label}>
            <h2 id="verified-heading">Verified skills</h2>
          </Badge>
          <div className="mt-4">
            <SkillScoreList
              scores={portfolio.skillScores}
              claimed={profile?.skills ?? []}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Filled badges are graded work samples. Outlined ones are self-reported.
            {portfolio.skillScores.some((score) => score.mode === "ai_allowed") &&
              " Scores tagged AI were earned with AI tools allowed and grade review and judgment."}
          </p>
        </section>

        {profile?.bio && (
          <section className="mt-10" aria-labelledby="about-heading">
            <Badge asChild className={label}>
              <h2 id="about-heading">About</h2>
            </Badge>
            <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line">
              {profile.bio}
            </p>
          </section>
        )}
      </div>

      <aside className="ink-panel h-fit rounded-3xl p-6 sm:p-7">
        <dl className="grid grid-cols-2 gap-6">
          <div>
            <dt className="text-xs font-medium text-white/60">Verified skills</dt>
            <dd className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
              {portfolio.skillScores.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-white/60">Challenges graded</dt>
            <dd className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
              {portfolio.evaluatedCount}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs font-medium text-white/60">Last verified</dt>
            <dd className="mt-1 text-lg font-semibold">
              {latest ? formatDate(latest.verifiedAt) : "—"}
            </dd>
          </div>
        </dl>
        <p className="mt-6 text-xs leading-relaxed text-white/60">
          Scores come from timed, one-attempt work samples graded against a rubric, then
          defended in an explain-your-code round. Companies on {siteConfig.name} see the
          same numbers.
        </p>
        <Link
          href={`/u/${portfolio.handle}/cv`}
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          <Printer className="size-4" aria-hidden />
          Printable CV
        </Link>
      </aside>

      {/* The person's own account of their background, tagged as such, across
          the full width so neither column trails off into empty space. */}
      {profile && (
        <div className="lg:col-span-2">
          <Suspense fallback={null}>
            <PublicBackground
              userId={portfolio.id}
              experience={profile.experience}
              education={profile.education}
              projects={profile.projects}
            />
          </Suspense>
        </div>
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
