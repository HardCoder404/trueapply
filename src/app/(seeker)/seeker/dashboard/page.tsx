import { ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { ChartEmpty, ChartPanel } from "@/components/charts/chart-panel";
import { DonutChart } from "@/components/charts/donut-chart";
import { StatBand } from "@/components/charts/stat-band";
import { TrendChart } from "@/components/charts/trend-chart";
import { OverviewSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  attemptOutcomes,
  average,
  stageColors,
  stageCounts,
  standingLabel,
} from "@/features/analytics/overview";
import { NextSteps, seekerSteps } from "@/features/analytics/components/next-steps";
import { SkillsMarket } from "@/features/analytics/components/skills-market";
import { seekerInsights } from "@/features/analytics/queries";
import { StageBadge, stageLabels } from "@/features/applications/components/stage-badge";
import { listSeekerApplications } from "@/features/applications/queries";
import { seekerCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import {
  submissionHref,
  submissionStatusCopy,
} from "@/features/challenges/components/challenge-card";
import { listUserAttempts, listUserSkillScores } from "@/features/challenges/queries";
import { CoachPrompt } from "@/features/coach/components/coach-prompt";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { countPendingInvites } from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";
import { formatDay, formatHours } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const more =
  "tap-target text-sm font-medium text-primary underline-offset-4 hover:underline";
const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

async function SeekerDashboard() {
  await connection();
  const account = await requireRole("seeker");
  const profile = account.seekerProfile;
  const completion = seekerCompletion(profile);
  const firstName = account.name.split(" ")[0];
  const [scores, attempts, applications, pendingInvites, insights] = await Promise.all([
    listUserSkillScores(account.id),
    listUserAttempts(account.id),
    listSeekerApplications(account.id),
    countPendingInvites(account.id),
    seekerInsights(account.id),
  ]);

  // Oldest first, the way the line reads.
  const graded = attempts
    .filter((attempt) => attempt.status === "evaluated" && attempt.score != null)
    .reverse();
  const authorship = graded.flatMap((attempt) =>
    attempt.authorship == null ? [] : [attempt.authorship],
  );
  const best = scores[0];
  const standing = new Map(insights.percentiles.map((p) => [p.skill.toLowerCase(), p]));
  const claims = (profile?.skills ?? []).filter(
    (skill) => !scores.some((score) => score.skill.toLowerCase() === skill.toLowerCase()),
  );
  const { responseRate, medianResponseHours } = insights.applications;
  const demand = new Map(insights.demand.map((d) => [d.skill, d]));
  const outcomes = attemptOutcomes(attempts.map((attempt) => attempt.status)).filter(
    (outcome) => outcome.value > 0,
  );
  const steps = seekerSteps({
    attempts,
    appliedJobIds: applications.map((application) => application.job.id),
    pendingInvites,
    completion,
    claims,
  });

  return (
    <div className="space-y-8">
      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1.55fr_1fr]">
        <div className="flex flex-col justify-center py-2">
          <Badge className="h-7 w-fit px-3 font-semibold">Welcome back</Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Hi, <span className="text-gradient-hero">{firstName}</span>.
          </h1>
          {profile?.headline && (
            <p className="mt-2 text-lg text-muted-foreground">{profile.headline}</p>
          )}
          {pendingInvites > 0 && (
            <Link
              href="/seeker/invites"
              className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 highlight-pill px-5 text-sm font-semibold"
            >
              <Sparkles className="size-4" />
              {pendingInvites} interview invitation{pendingInvites === 1 ? "" : "s"}{" "}
              waiting for your answer
              <ArrowRight className="size-4" />
            </Link>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm">
              <Link href="/jobs">Browse open roles</Link>
            </Button>
            {account.handle && (
              <Button asChild variant="outline" className="h-11 px-5 text-sm">
                <Link href={`/u/${account.handle}`}>Public portfolio</Link>
              </Button>
            )}
            <Button asChild variant="ghost" className="h-11 px-4 text-sm">
              <Link href="/seeker/insights">Insights</Link>
            </Button>
          </div>
        </div>

        <CoachPrompt
          questions={[
            scores.length
              ? "Which open roles fit my verified skills?"
              : "Which roles should I try first?",
            claims.length
              ? `How do I get ${claims[0]} verified?`
              : "Which skill should I learn next?",
            "What salary can I ask for?",
          ]}
        />
      </div>

      <StatBand
        label="Your numbers"
        stats={[
          {
            label: "Verified skills",
            value: scores.length,
            hint: best
              ? `Best: ${best.skill} at ${best.score}`
              : "A graded challenge verifies one",
          },
          {
            label: "Average verified score",
            value: average(scores.map((score) => score.score)) ?? "—",
            hint: scores.length
              ? "What companies see in the talent pool"
              : "Appears with your first score",
          },
          {
            label: "Authorship",
            value: average(authorship) ?? "—",
            hint: authorship.length
              ? `Across ${plural(authorship.length, "explain-your-code round")}`
              : "From the round after each challenge",
          },
          {
            label: "Applications",
            value: applications.length,
            hint: applications.length
              ? `${responseRate ?? 0}% got a reply`
              : "None sent yet",
          },
        ]}
      />

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1.55fr_1fr]">
        <ChartPanel
          id="scores-heading"
          title="Scores over time"
          action={
            <Link href="/seeker/insights" className={more}>
              Insights
            </Link>
          }
          note={
            graded.length > 0 &&
            "Every graded attempt, oldest first. The verified score is the code score scaled by authorship, and it is the one that ranks."
          }
        >
          {graded.length ? (
            <TrendChart
              title="Verified and code score for each graded attempt"
              max={100}
              points={graded.map((attempt) => {
                const day = formatDay(attempt.submittedAt ?? attempt.startedAt);
                return {
                  label: day,
                  title: attempt.title,
                  note: `${attempt.skill} · ${day}`,
                };
              })}
              series={[
                {
                  name: "Verified score",
                  color: "var(--chart-1)",
                  values: graded.map((attempt) => attempt.score ?? 0),
                },
                {
                  name: "Code score",
                  color: "var(--chart-2)",
                  values: graded.map(
                    (attempt) => attempt.codeScore ?? attempt.score ?? 0,
                  ),
                },
              ]}
            />
          ) : (
            <ChartEmpty>
              No graded challenge yet. Take one for a role you like and the line starts
              here.
            </ChartEmpty>
          )}
        </ChartPanel>

        <ChartPanel
          id="stages-heading"
          title="Applications by stage"
          centered
          note={
            !applications.length
              ? "Finish a role's challenge, then apply with the score. Each application shows up here by stage."
              : responseRate
                ? `${responseRate}% got a reply${medianResponseHours == null ? "" : `, half of them within ${formatHours(medianResponseHours)}`}.`
                : "No company has replied yet. Each has seven days before it is marked a slow responder."
          }
        >
          <DonutChart
            title="Applications by stage"
            unit={["application", "applications"]}
            segments={stageCounts(applications.map((a) => a.status)).map(
              ({ stage, count }) => ({
                label: stageLabels[stage],
                value: count,
                color: stageColors[stage],
              }),
            )}
          />
        </ChartPanel>
      </div>

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1.55fr_1fr] lg:items-start">
        <div className="space-y-4">
          <ChartPanel
            id="skills-heading"
            title="Your skills and the market"
            action={
              profile?.experienceLevel && (
                <Badge variant="secondary">
                  {experienceLevelLabels[profile.experienceLevel]}
                </Badge>
              )
            }
            note={
              scores.length > 0 &&
              "Scores come from graded challenges. Under each: where you stand among everyone verified in that skill, and the open roles on TrueApply that ask for it."
            }
          >
            {scores.length || claims.length ? (
              <SkillsMarket
                rows={[
                  ...scores.map((score) => {
                    const market = demand.get(score.skill.toLowerCase());
                    return {
                      skill: score.skill,
                      score: score.score,
                      ai: score.mode === "ai_allowed",
                      standing: standingLabel(standing.get(score.skill.toLowerCase())),
                      openings: market?.openings,
                      medianLakhs: market?.medianLakhs,
                    };
                  }),
                  ...claims.map((skill) => ({ skill, score: null })),
                ]}
              />
            ) : (
              <ChartEmpty>
                No skills on your profile yet. Add the ones you claim in settings, then
                let a graded challenge turn each into a score.
              </ChartEmpty>
            )}
          </ChartPanel>

          <ChartPanel
            id="challenges-heading"
            title="Challenges"
            action={
              outcomes.length > 0 && (
                <span className="flex flex-wrap gap-1.5">
                  {outcomes.map((outcome) => (
                    <Badge
                      key={outcome.label}
                      variant="secondary"
                      className="tabular-nums"
                    >
                      {outcome.value} {outcome.label.toLowerCase()}
                    </Badge>
                  ))}
                </span>
              )
            }
          >
            {attempts.length ? (
              <ul className="-my-3.5 divide-y divide-border">
                {attempts.slice(0, 5).map((attempt) => (
                  <li
                    key={attempt.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold tracking-tight">
                        <Link
                          href={submissionHref(attempt.challengeId, attempt.status)}
                          className="tap-target transition-colors hover:text-primary"
                        >
                          {attempt.title}
                        </Link>
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {attempt.jobTitle} · {attempt.skill}
                        {attempt.live && " · live round"}
                      </p>
                    </div>
                    {attempt.status === "evaluated" ? (
                      <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                        {attempt.score}
                        <span className="text-sm font-normal text-muted-foreground">
                          {" "}
                          / 100
                        </span>
                      </span>
                    ) : (
                      <Badge
                        variant={attempt.status === "failed" ? "outline" : "warning"}
                      >
                        {submissionStatusCopy[attempt.status]}
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <ChartEmpty>
                You have not started a challenge. Open a role and its challenges are one
                click away.
              </ChartEmpty>
            )}
          </ChartPanel>
        </div>

        <div className="space-y-4">
          <ChartPanel id="steps-heading" title="Next steps">
            <NextSteps steps={steps} />
          </ChartPanel>

          {applications.length > 0 && (
            <ChartPanel
              id="applications-heading"
              title="Latest applications"
              action={
                <Link href="/seeker/applications" className={more}>
                  Track all
                </Link>
              }
            >
              <ul className="-my-3 divide-y divide-border">
                {applications.slice(0, 4).map((application) => (
                  <li key={application.id} className="flex items-center gap-3 py-3">
                    <CompanyMark
                      name={application.job.company.name}
                      className="size-9 text-sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold tracking-tight">
                        {application.job.title}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {application.job.company.name}
                      </p>
                    </div>
                    <StageBadge stage={application.status} />
                  </li>
                ))}
              </ul>
            </ChartPanel>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SeekerDashboardPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <SeekerDashboard />
    </Suspense>
  );
}
