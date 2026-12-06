import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { VerifiedTick } from "@/components/layout/verified-tick";
import type { SeekerProfile } from "@/features/auth/types";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Button } from "@/components/ui/button";
import { getCachedPortfolio } from "@/features/challenges/cache";
import { PrintButton } from "@/features/challenges/components/print-button";
import { experienceLevelLabels, siteConfig } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import {
  employmentLabels,
  formatRange,
  formatSpan,
  monthsBetween,
  newestFirst,
  workplaceLabels,
} from "@/features/settings/background";
import { profileLinks } from "@/features/settings/links";

type CvPageProps = PageProps<"/u/[handle]/cv">;

const heading = "text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase";

export async function generateMetadata({ params }: CvPageProps): Promise<Metadata> {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) return { title: "Profile not found" };
  return {
    title: `${portfolio.name} · CV`,
    robots: { index: false },
    alternates: { canonical: `/u/${portfolio.handle}` },
  };
}

// A printable one-pager built from the public portfolio: the verified scores
// with their dates, then whatever else the candidate chose to share.
async function Cv({ params }: Pick<CvPageProps, "params">) {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) notFound();

  const profile = portfolio.seekerProfile;
  const verified = new Set(
    portfolio.skillScores.map((score) => score.skill.toLowerCase()),
  );
  const claimed = (profile?.skills ?? []).filter(
    (skill) => !verified.has(skill.toLowerCase()),
  );
  const portfolioUrl = `${siteConfig.url}/u/${portfolio.handle}`;
  const facts = [
    profile?.currentPosition,
    profile?.location,
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    portfolioUrl.replace(/^https?:\/\//, ""),
  ].filter(Boolean);
  // Printed, a link is only worth its address.
  const links = profileLinks(profile).map(({ href }) =>
    href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
  );

  return (
    <article className="mx-auto w-full max-w-3xl">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <p className="max-w-md text-sm text-muted-foreground">
          A one-page CV built from the public portfolio. Print it or save it as a PDF and
          attach it anywhere.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="h-11 px-5 text-sm">
            <Link href={`/u/${portfolio.handle}`}>Portfolio</Link>
          </Button>
          <PrintButton />
        </div>
      </div>

      <div className="border-b border-border pb-6">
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
        {facts.length > 0 && (
          <p className="mt-3 text-sm text-muted-foreground">{facts.join(" · ")}</p>
        )}
        {links.length > 0 && (
          <p className="mt-1 text-sm break-all text-muted-foreground">
            {links.join(" · ")}
          </p>
        )}
      </div>

      <section className="mt-8" aria-labelledby="cv-verified">
        <h2 id="cv-verified" className={heading}>
          Verified skills
        </h2>
        {portfolio.skillScores.length ? (
          <table className="mt-3 w-full text-sm">
            <thead className="sr-only">
              <tr>
                <th>Skill</th>
                <th>Score</th>
                <th>Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {portfolio.skillScores.map((score) => (
                <tr key={score.id}>
                  <td className="py-2.5 font-medium">
                    {score.skill}
                    {score.mode === "ai_allowed" && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        AI tools allowed
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">
                    {score.score}
                    <span className="font-normal text-muted-foreground"> / 100</span>
                  </td>
                  <td className="py-2.5 text-right text-muted-foreground tabular-nums">
                    {formatDate(score.verifiedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No graded challenges yet.</p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Each score comes from a timed, one-attempt work sample graded against a rubric,
          then defended in an explain-your-code round. Live record: {portfolioUrl}
        </p>
      </section>

      {claimed.length > 0 && (
        <section className="mt-8" aria-labelledby="cv-other">
          <h2 id="cv-other" className={heading}>
            Other skills
          </h2>
          <p className="mt-3 text-sm leading-relaxed">{claimed.join(" · ")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Self-reported, not yet verified.
          </p>
        </section>
      )}

      {profile?.preferredRoles.length ? (
        <section className="mt-8" aria-labelledby="cv-roles">
          <h2 id="cv-roles" className={heading}>
            Looking for
          </h2>
          <p className="mt-3 text-sm leading-relaxed">
            {profile.preferredRoles.join(", ")}
          </p>
        </section>
      ) : null}

      {profile?.bio && (
        <section className="mt-8" aria-labelledby="cv-about">
          <h2 id="cv-about" className={heading}>
            About
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line">
            {profile.bio}
          </p>
        </section>
      )}

      {profile && (
        <Suspense fallback={null}>
          <CvBackground profile={profile} />
        </Suspense>
      )}

      <p className="mt-10 border-t border-border pt-4 text-xs text-muted-foreground">
        Generated by {siteConfig.name} from {portfolioUrl}. Scores there update as new
        challenges are graded.
      </p>
    </article>
  );
}

// Roles, education and projects. Rendered per request, since a current
// role's length runs to today.
async function CvBackground({
  profile,
}: {
  profile: Pick<SeekerProfile, "experience" | "education" | "projects">;
}) {
  await connection();
  return (
    <>
      {profile.experience.length ? (
        <section className="mt-8" aria-labelledby="cv-experience">
          <h2 id="cv-experience" className={heading}>
            Experience{" "}
            <span className="tracking-normal normal-case">(self-reported)</span>
          </h2>
          <ul className="mt-3 space-y-4">
            {newestFirst(profile.experience).map((entry) => (
              <li key={entry.id} className="break-inside-avoid text-sm">
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-semibold">
                    {entry.title} · {entry.company}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatRange(entry.start, entry.end)} ·{" "}
                    {formatSpan(monthsBetween(entry.start, entry.end))}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  {[
                    employmentLabels[entry.type],
                    entry.location,
                    entry.workplace && workplaceLabels[entry.workplace],
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {entry.description && (
                  <p className="mt-1 leading-relaxed whitespace-pre-line">
                    {entry.description}
                  </p>
                )}
                {entry.skills.length > 0 && (
                  <p className="mt-1 text-muted-foreground">{entry.skills.join(" · ")}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {profile.education.length ? (
        <section className="mt-8" aria-labelledby="cv-education">
          <h2 id="cv-education" className={heading}>
            Education <span className="tracking-normal normal-case">(self-reported)</span>
          </h2>
          <ul className="mt-3 space-y-3">
            {newestFirst(profile.education).map((entry) => (
              <li key={entry.id} className="break-inside-avoid text-sm">
                <p className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-semibold">{entry.school}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {formatRange(entry.start, entry.end, "Now")}
                  </span>
                </p>
                <p>
                  {[entry.degree, entry.field].filter(Boolean).join(", ")}
                  {entry.grade && (
                    <span className="text-muted-foreground"> · {entry.grade}</span>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {profile.projects.length ? (
        <section className="mt-8" aria-labelledby="cv-projects">
          <h2 id="cv-projects" className={heading}>
            Projects <span className="tracking-normal normal-case">(self-reported)</span>
          </h2>
          <ul className="mt-3 space-y-4">
            {newestFirst(profile.projects).map((entry) => (
              <li key={entry.id} className="break-inside-avoid text-sm">
                <p className="font-semibold">{entry.name}</p>
                {entry.description && (
                  <p className="mt-0.5 leading-relaxed">{entry.description}</p>
                )}
                {(entry.url || entry.repoUrl || entry.skills.length > 0) && (
                  <p className="mt-0.5 [overflow-wrap:anywhere] text-muted-foreground">
                    {[entry.url, entry.repoUrl, entry.skills.join(", ")]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

export default function CvPage({ params }: CvPageProps) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Cv params={params} />
    </Suspense>
  );
}
