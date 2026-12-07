import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { MatchesSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { AiTag } from "@/features/challenges/components/ai-tag";
import { getCompanyJob } from "@/features/jobs/queries";
import { rankCandidates } from "@/features/talent/actions";
import { MatchFactors } from "@/features/talent/components/match-factors";
import { listJobInvites, listJobMatches } from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";
import { formatDate } from "@/lib/format";

import { BackLink, PageHeader } from "@/components/layout/page-header";
import { talentRef } from "@/features/talent/ref";

export const metadata: Metadata = {
  title: "Matches",
  robots: { index: false },
};

type MatchesPageProps = PageProps<"/recruiter/jobs/[id]/matches">;

const inviteBadge = {
  pending: { variant: "warning", label: "Invited" },
  accepted: { variant: "success", label: "Accepted" },
  declined: { variant: "outline", label: "Declined" },
} as const;

async function Matches({ params }: Pick<MatchesPageProps, "params">) {
  await connection();
  const account = await requireRole("recruiter");
  const job = account.company
    ? await getCompanyJob((await params).id, account.company.id)
    : null;
  if (!job) notFound();

  const [matches, invites] = await Promise.all([
    listJobMatches(job.id),
    listJobInvites(job.id),
  ]);
  const inviteBy = new Map(invites.map((i) => [i.userId, i.status]));
  const computedAt = matches[0]?.computedAt ?? null;

  return (
    <div className="space-y-8">
      <BackLink href={`/recruiter/jobs/${job.id}`}>{job.title}</BackLink>

      <PageHeader
        eyebrow="Matches"
        title={
          matches.length ? (
            <>
              {matches.length} <span className="text-gradient-hero">proven</span>{" "}
              candidate{matches.length === 1 ? "" : "s"} for this role.
            </>
          ) : (
            <>
              Find candidates who already{" "}
              <span className="text-gradient-hero">proved it</span>.
            </>
          )
        }
        description="Ranked by verified skill match, challenge performance and where they are headed. Nobody here has applied yet. Names stay hidden until they accept an invitation."
        actions={
          <form action={rankCandidates}>
            <input type="hidden" name="jobId" value={job.id} />
            <Button
              type="submit"
              variant={matches.length ? "outline" : "default"}
              className="h-11 px-5"
            >
              <Sparkles data-icon="inline-start" />
              {matches.length ? "Refresh ranking" : "Rank candidates"}
            </Button>
            {computedAt && (
              <p className="mt-2 text-right text-xs text-muted-foreground">
                Ranked {formatDate(computedAt)}
              </p>
            )}
          </form>
        }
      />

      {matches.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          Press Rank candidates. It compares every discoverable seeker with graded skills
          against this role and explains the top fits.
        </p>
      ) : (
        <ol className="space-y-4">
          {matches.map((match, index) => {
            const status = inviteBy.get(match.userId);
            return (
              <li
                key={match.id}
                className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
              >
                <div className="flex flex-wrap items-start gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                      <div className="min-w-0">
                        <h2 className="text-lg font-bold tracking-tight">
                          <Link
                            href={`/recruiter/talent/${talentRef(job.companyId, match.userId)}?job=${job.id}`}
                            className="tap-target underline-offset-4 hover:underline"
                          >
                            {match.label}
                          </Link>
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {[
                            match.profile?.experienceLevel &&
                              experienceLevelLabels[match.profile.experienceLevel],
                            match.profile?.location,
                            match.profile?.preferredRoles.length
                              ? `wants ${match.profile.preferredRoles.slice(0, 2).join(", ")}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <p className="text-3xl font-bold tracking-tight tabular-nums">
                        <span className="text-gradient-hero">{match.score}</span>
                        <span className="text-sm font-medium text-muted-foreground">
                          {" "}
                          /100
                        </span>
                      </p>
                    </div>

                    <MatchFactors factors={match} />

                    {match.reasoning && (
                      <p className="rounded-2xl bg-muted px-4 py-3 text-[15px] leading-relaxed">
                        {match.reasoning}
                      </p>
                    )}

                    <ul className="flex flex-wrap gap-1.5">
                      {match.verified.slice(0, 6).map((skill) => (
                        <li key={skill.skill}>
                          <Badge className="h-7 gap-1.5 px-3">
                            {skill.skill}
                            {skill.mode === "ai_allowed" && <AiTag />}
                            <span className="tabular-nums opacity-70">{skill.score}</span>
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="basis-full sm:basis-auto">
                    {status ? (
                      <Badge
                        variant={inviteBadge[status].variant}
                        className="h-9 px-4 text-sm"
                      >
                        {inviteBadge[status].label}
                      </Badge>
                    ) : (
                      <Button
                        asChild
                        variant="outline"
                        className="h-11 w-full px-5 sm:w-auto"
                      >
                        <Link
                          href={`/recruiter/talent/${talentRef(job.companyId, match.userId)}?job=${job.id}`}
                        >
                          Invite to interview
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default function MatchesPage({ params }: MatchesPageProps) {
  return (
    <Suspense fallback={<MatchesSkeleton />}>
      <Matches params={params} />
    </Suspense>
  );
}
