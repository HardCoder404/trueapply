import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { ArrowRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { after, connection } from "next/server";
import { Suspense } from "react";

import { ChartEmpty, ChartPanel } from "@/components/charts/chart-panel";
import { DonutChart } from "@/components/charts/donut-chart";
import { StatBand } from "@/components/charts/stat-band";
import { TrendChart } from "@/components/charts/trend-chart";
import { OverviewSkeleton } from "@/components/layout/dashboard-skeleton";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db";
import { users } from "@/db/schema";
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
import { stageLabels } from "@/features/applications/components/stage-badge";
import { listSeekerApplications } from "@/features/applications/queries";
import { seekerCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import {
  submissionHref,
  submissionStatusCopy,
} from "@/features/challenges/components/challenge-card";
import { listUserAttempts, listUserSkillScores } from "@/features/challenges/queries";
import { CoachPrompt } from "@/features/coach/components/coach-prompt";
import { countPendingInvites } from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";
import { formatDay, formatHours } from "@/lib/format";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const more =
  "tap-target text-sm font-medium text-primary underline-offset-4 hover:underline";
// One attempt per row: name and score on a phone, the full breakdown from lg up.
const attemptGrid =
  "grid-cols-[minmax(0,1fr)_auto] gap-x-6 lg:grid-cols-[minmax(0,2.2fr)_5rem_4rem_6rem_minmax(10rem,1.3fr)]";

// A secondary action on the dark header.
const onInk =
  "inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold transition-colors hover:bg-white/10";
const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

async function SeekerDashboard() {
  await connection();
  const account = await requireRole("seeker");
  const profile = account.seekerProfile;
  const completion = seekerCompletion(profile);
  const firstName = account.name.split(" ")[0];
  const [scores, attempts, applications, pendingInvites, insights, clerkUser] =
    await Promise.all([
      listUserSkillScores(account.id),
      listUserAttempts(account.id),
      listSeekerApplications(account.id),
      countPendingInvites(account.id),
      seekerInsights(account.id),
      currentUser(),
    ]);

  // Clerk hands out a generated avatar when nobody uploaded one; the initial
  // reads better than that.
  const photo = clerkUser?.hasImage ? clerkUser.imageUrl : null;
  // The tick means two things were checked: the email was confirmed at sign-in
  // and at least one skill was proven in a graded challenge.
  const emailVerified =
    clerkUser?.primaryEmailAddress?.verification?.status === "verified";
  const verified = isVerifiedPerson(emailVerified, scores.length);
  // Pages that show this person to others read the stored copy, so keep it in
  // step with Clerk whenever the two differ.
  if (clerkUser && emailVerified !== account.emailVerified) {
    after(() =>
      getDb().update(users).set({ emailVerified }).where(eq(users.id, account.id)),
    );
  }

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
  // Short facts under the greeting, skipping what the profile does not have.
  const facts = [
    `Profile ${completion.percent}% complete`,
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    profile?.location,
    scores.length > 0 && plural(scores.length, "verified skill"),
  ].filter((fact): fact is string => Boolean(fact));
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
      <section className="ink-panel grid gap-8 rounded-3xl p-6 *:min-w-0 sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10">
        <div>
          <div className="flex items-center gap-4">
            <Link
              href="/seeker/settings"
              aria-label={`Profile ${completion.percent}% complete. Edit your profile`}
              className="relative grid size-16 shrink-0 place-items-center rounded-full transition-transform hover:scale-105 sm:size-20"
            >
              <svg
                aria-hidden
                viewBox="0 0 36 36"
                className="absolute inset-0 size-full -rotate-90"
              >
                <defs>
                  <linearGradient id="profile-ring" x1="0" x2="1">
                    <stop offset="0" stopColor="#6f8cff" />
                    <stop offset="1" stopColor="#ff8fcf" />
                  </linearGradient>
                </defs>
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  strokeWidth="2.5"
                  className="stroke-white/15"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="16"
                  fill="none"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  stroke="url(#profile-ring)"
                  pathLength={100}
                  strokeDasharray={`${completion.percent} 100`}
                />
              </svg>
              {photo ? (
                <Image
                  src={photo}
                  alt=""
                  width={80}
                  height={80}
                  className="absolute inset-1.5 size-[calc(100%-0.75rem)] rounded-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold sm:text-2xl">
                  {firstName.charAt(0).toUpperCase()}
                </span>
              )}
            </Link>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/60">Welcome back</p>
              <h1 className="flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                <span>
                  Hi, <span className="text-gradient">{firstName}</span>.
                </span>
                {verified && <VerifiedTick className="size-7 sm:size-8" />}
              </h1>
            </div>
          </div>

          {profile?.headline && (
            <p className="mt-5 text-lg text-white/70">{profile.headline}</p>
          )}
          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-white/80">
            {facts.map((fact) => (
              <li key={fact} className="rounded-full bg-white/10 px-3 py-1.5">
                {fact}
              </li>
            ))}
          </ul>

          {pendingInvites > 0 && (
            <Link
              href="/seeker/invites"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-semibold transition-colors hover:bg-white/15"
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
              <Link href={`/u/${account.handle}`} className={onInk}>
                Public portfolio
              </Link>
            )}
            <Link href="/seeker/insights" className={onInk}>
              Insights
            </Link>
          </div>
        </div>

        <CoachPrompt
          className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-6"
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
      </section>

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
          action={
            applications.length > 0 && (
              <Link href="/seeker/applications" className={more}>
                Track all
              </Link>
            )
          }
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

      <div className="space-y-4">
        <ChartPanel id="steps-heading" title="Next steps">
          <NextSteps steps={steps} />
        </ChartPanel>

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
              No skills on your profile yet. Add the ones you claim in settings, then let
              a graded challenge turn each into a score.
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
                  <Badge key={outcome.label} variant="secondary" className="tabular-nums">
                    {outcome.value} {outcome.label.toLowerCase()}
                  </Badge>
                ))}
              </span>
            )
          }
        >
          {attempts.length ? (
            <div>
              <div
                aria-hidden
                className={`${attemptGrid} hidden rounded-xl bg-secondary/70 px-3 py-2.5 text-xs font-semibold text-muted-foreground lg:grid`}
              >
                <span>Challenge</span>
                <span>Date</span>
                <span className="text-right">Code</span>
                <span className="text-right">Authorship</span>
                <span>Verified score</span>
              </div>
              <ul className="divide-y divide-border">
                {attempts.slice(0, 6).map((attempt) => (
                  <li
                    key={attempt.id}
                    className={`${attemptGrid} grid items-center py-3.5 transition-colors first:pt-0 last:pb-0 hover:bg-muted/50 lg:px-3 lg:first:pt-3.5 lg:last:pb-3.5`}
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
                    <span className="hidden text-sm text-muted-foreground tabular-nums lg:block">
                      {formatDay(attempt.submittedAt ?? attempt.startedAt)}
                    </span>
                    {attempt.status === "evaluated" ? (
                      <>
                        <span className="hidden text-right text-sm tabular-nums lg:block">
                          {attempt.codeScore ?? attempt.score}
                        </span>
                        <span className="hidden text-right text-sm tabular-nums lg:block">
                          {attempt.authorship ?? "—"}
                        </span>
                        <div className="flex items-center justify-end gap-3">
                          <span
                            aria-hidden
                            className="hidden h-2 flex-1 overflow-hidden rounded-full bg-chart-1/15 lg:block"
                          >
                            <span
                              className="block h-full rounded-full bg-chart-1"
                              style={{ width: `${Math.max(2, attempt.score ?? 0)}%` }}
                            />
                          </span>
                          <span className="shrink-0 text-lg font-bold tracking-tight tabular-nums">
                            {attempt.score}
                            <span className="text-sm font-normal text-muted-foreground">
                              {" "}
                              / 100
                            </span>
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-end lg:col-span-3 lg:justify-start">
                        <Badge
                          variant={attempt.status === "failed" ? "outline" : "warning"}
                        >
                          {submissionStatusCopy[attempt.status]}
                        </Badge>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ChartEmpty>
              You have not started a challenge. Open a role and its challenges are one
              click away.
            </ChartEmpty>
          )}
        </ChartPanel>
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
