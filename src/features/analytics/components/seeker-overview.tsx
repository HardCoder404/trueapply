import {
  ArrowRight,
  BadgeCheck,
  Check,
  CodeXml,
  FingerprintPattern,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ChartEmpty, ChartPanel } from "@/components/charts/chart-panel";
import { DonutChart } from "@/components/charts/donut-chart";
import { ScoreDial } from "@/components/charts/score-dial";
import { ScoreRing } from "@/components/charts/score-ring";
import { StatTiles } from "@/components/charts/stat-tiles";
import { TrendChart } from "@/components/charts/trend-chart";
import { CompletionRing } from "@/components/layout/completion-ring";
import { NotVerifiedYet, VerifiedTick } from "@/components/layout/verified-tick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { skillScores } from "@/db/schema";
import {
  attemptOutcomes,
  average,
  stageColors,
  stageCounts,
  standingLabel,
} from "@/features/analytics/overview";
import type { seekerInsights } from "@/features/analytics/queries";
import { stageLabels } from "@/features/applications/components/stage-badge";
import { seekerCompletion } from "@/features/auth/profile-completion";
import type { SeekerProfile } from "@/features/auth/types";
import type { VerificationGap } from "@/features/auth/verified";
import {
  submissionHref,
  submissionStatusCopy,
} from "@/features/challenges/components/challenge-card";
import { proctorStrikeLimit } from "@/features/challenges/proctoring";
import { cn } from "@/lib/utils";
import type { listUserAttempts } from "@/features/challenges/queries";
import { CoachPrompt } from "@/features/coach/components/coach-prompt";
import { gapHref } from "@/features/settings/profile-sections";
import { experienceLevelLabels, type ApplicationStage } from "@/lib/constants";
import { formatDay, formatHours } from "@/lib/format";

import { NextSteps, seekerSteps } from "./next-steps";
import { SkillsMarket } from "./skills-market";

type Attempt = Awaited<ReturnType<typeof listUserAttempts>>[number];
type Insights = Awaited<ReturnType<typeof seekerInsights>>;

export type SeekerOverviewProps = {
  name: string;
  handle: string | null;
  // The person's own photo. Null falls back to their initial.
  photo: string | null;
  // What still stands between them and the blue tick. Empty means verified.
  gaps: VerificationGap[];
  profile: SeekerProfile | null;
  // Best first.
  scores: Array<Pick<typeof skillScores.$inferSelect, "skill" | "score" | "mode">>;
  // Newest first.
  attempts: Attempt[];
  applications: Array<{ status: ApplicationStage; job: { id: string } }>;
  pendingInvites: number;
  insights: Pick<Insights, "percentiles" | "demand" | "applications">;
};

const more =
  "tap-target text-sm font-medium text-primary underline-offset-4 hover:underline";
// One attempt per row: name and score up to small laptops, the full
// breakdown from xl up.
const attemptGrid =
  "grid-cols-[minmax(0,1fr)_auto] gap-x-5 xl:grid-cols-[minmax(0,2fr)_4rem_5.5rem_8.5rem_4rem_3.5rem_5.5rem_minmax(8rem,1fr)]";
// A secondary action on the dark header.
const onInk =
  "inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-semibold transition-colors hover:bg-white/10";
// Blocks rise into place one after another when the page arrives.
const rise =
  "fill-mode-backwards duration-500 fade-in slide-in-from-bottom-3 motion-safe:animate-in";
const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const path = [
  {
    title: "Take a role's challenge",
    detail: "It is graded, and the score goes on your profile.",
  },
  {
    title: "Apply with that score",
    detail: "The application shows up here, stage by stage.",
  },
  {
    title: "Get an answer",
    detail: "A company has seven days to respond before it is marked a slow responder.",
  },
];

// Shown before the first application: how one gets here, with the steps
// already behind the seeker ticked off.
function ApplicationPath({ reached }: { reached: number }) {
  return (
    <div>
      <ol className="space-y-5">
        {path.map((step, index) => (
          <li key={step.title} className="relative flex gap-4">
            {index < path.length - 1 && (
              <span
                aria-hidden
                className="absolute top-9 -bottom-5 left-[1.0625rem] w-px bg-border"
              />
            )}
            <span
              className={`relative grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${
                index < reached
                  ? "bg-success text-success-foreground"
                  : index === reached
                    ? "bg-brand text-white shadow-glow"
                    : "bg-secondary text-muted-foreground"
              }`}
            >
              {index < reached ? <Check className="size-4" aria-hidden /> : index + 1}
              {index < reached && <span className="sr-only">Done</span>}
            </span>
            <div className="min-w-0 pt-1">
              <p className="font-semibold tracking-tight">{step.title}</p>
              <p className="mt-0.5 text-sm text-pretty text-muted-foreground">
                {step.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <Button asChild variant="outline" className="mt-6 h-11 px-5 text-sm">
        <Link href="/jobs">Browse open roles</Link>
      </Button>
    </div>
  );
}

// With a single graded attempt there is no line to draw yet, so the attempt
// itself is the figure.
function FirstScore({ attempt }: { attempt: Attempt }) {
  const rows = [
    { label: "Verified score", value: attempt.score ?? 0, fill: "bg-chart-1" },
    {
      label: "Code score",
      value: attempt.codeScore ?? attempt.score ?? 0,
      fill: "bg-chart-2",
    },
    ...(attempt.authorship == null
      ? []
      : [{ label: "Authorship", value: attempt.authorship, fill: "bg-chart-3" }]),
  ];

  return (
    <div className="flex flex-1 flex-col justify-center gap-6 sm:flex-row sm:items-center sm:gap-8">
      <ScoreRing value={attempt.score} className="size-32 self-center text-4xl" />
      <div className="min-w-0 flex-1">
        <p className="font-bold tracking-tight text-pretty">{attempt.title}</p>
        <p className="text-sm text-muted-foreground">
          {attempt.skill} · {formatDay(attempt.submittedAt ?? attempt.startedAt)}
        </p>
        <dl className="mt-5 space-y-3.5">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[1fr_auto] gap-x-3 text-sm">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-semibold tabular-nums">
                {row.value}
                <span className="font-normal text-muted-foreground"> / 100</span>
              </dd>
              <dd
                aria-hidden
                className="col-span-2 mt-1.5 h-2 overflow-hidden rounded-full bg-secondary"
              >
                <span
                  className={`block h-full rounded-full motion-safe:animate-grow ${row.fill}`}
                  style={{ width: `${Math.max(2, row.value)}%` }}
                />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// The seeker's overview: who they are, the score companies see, the coach,
// then the numbers, the charts and what to do next.
export function SeekerOverview({
  name,
  handle,
  photo,
  gaps,
  profile,
  scores,
  attempts,
  applications,
  pendingInvites,
  insights,
}: SeekerOverviewProps) {
  const firstName = name.split(" ")[0];
  const completion = seekerCompletion(profile);
  // Oldest first, the way the line reads.
  const graded = attempts
    .filter((attempt) => attempt.status === "evaluated" && attempt.score != null)
    .reverse();
  const authorship = graded.flatMap((attempt) =>
    attempt.authorship == null ? [] : [attempt.authorship],
  );
  const best = scores.at(0);
  const standing = new Map(insights.percentiles.map((p) => [p.skill.toLowerCase(), p]));
  const demand = new Map(insights.demand.map((d) => [d.skill, d]));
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
    <div className="space-y-4 lg:space-y-5">
      <div className="grid gap-4 *:min-w-0 md:grid-cols-12 lg:gap-5">
        <section
          className={`ink-panel flex flex-col justify-center rounded-3xl p-6 sm:p-8 md:col-span-7 xl:col-span-5 ${rise}`}
        >
          <div className="flex items-center gap-4">
            <CompletionRing
              percent={completion.percent}
              href="/seeker/profile"
              label={`Profile ${completion.percent}% complete. Edit your profile`}
            >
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
            </CompletionRing>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/60">Welcome back</p>
              <h1 className="flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                <span>
                  Hi, <span className="text-gradient">{firstName}</span>.
                </span>
                {gaps.length ? (
                  <NotVerifiedYet
                    gaps={gaps}
                    href={gapHref(gaps[0], completion.missing)}
                    className="size-5 sm:size-6"
                  />
                ) : (
                  <VerifiedTick className="size-7 sm:size-8" />
                )}
              </h1>
            </div>
          </div>

          {profile?.headline && (
            <p className="mt-5 text-lg text-pretty text-white/70">{profile.headline}</p>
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
              className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold transition-colors hover:bg-white/15"
            >
              <Sparkles className="size-4 shrink-0" aria-hidden />
              {plural(pendingInvites, "interview invitation")} waiting for your answer
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm">
              <Link href="/jobs">Browse open roles</Link>
            </Button>
            {handle && (
              <Link href={`/u/${handle}`} className={onInk}>
                Public portfolio
              </Link>
            )}
            <Link href="/seeker/insights" className={onInk}>
              Insights
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="score-heading"
          className={`score-panel flex flex-col items-center justify-center rounded-3xl p-6 text-center delay-75 md:col-span-5 xl:col-span-3 ${rise}`}
        >
          <h2
            id="score-heading"
            className="inline-flex h-7 items-center gap-1.5 rounded-full bg-black/20 px-3 text-xs font-semibold"
          >
            <ShieldCheck className="size-3.5" aria-hidden />
            Average verified score
          </h2>
          <ScoreDial
            value={average(scores.map((score) => score.score))}
            label="Average verified score"
            className="mt-5"
          />
          <p className="mt-2 text-sm text-pretty text-white/90">
            {scores.length
              ? "What companies see in the talent pool"
              : "Appears with your first graded challenge"}
          </p>
          {best ? (
            <p className="mt-4 inline-flex max-w-full items-center gap-1.5 rounded-full bg-black/20 px-3 py-1.5 text-xs font-semibold">
              <Trophy className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                Best: {best.skill} at {best.score}
              </span>
            </p>
          ) : (
            <Link
              href="/jobs"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
            >
              Find a role to try
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </section>

        <CoachPrompt
          className={`ink-panel flex flex-col justify-center rounded-3xl p-6 delay-150 sm:p-7 md:col-span-12 xl:col-span-4 ${rise}`}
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

      <div className={`delay-200 ${rise}`}>
        <StatTiles
          label="Your numbers"
          stats={[
            {
              icon: BadgeCheck,
              tone: "green",
              label: "Verified skills",
              value: scores.length,
              hint: !scores.length
                ? "A graded challenge verifies one"
                : claims.length
                  ? `${plural(claims.length, "claim")} left to verify`
                  : "Every skill on your profile is proven",
            },
            {
              icon: FingerprintPattern,
              tone: "violet",
              label: "Authorship",
              value: average(authorship) ?? "—",
              hint: authorship.length
                ? `Across ${plural(authorship.length, "explain-your-code round")}`
                : "From the round after each challenge",
            },
            {
              icon: CodeXml,
              tone: "blue",
              label: "Challenges taken",
              value: attempts.length,
              hint: graded.length
                ? `${graded.length} scored`
                : attempts.length
                  ? "None scored yet"
                  : "None started yet",
            },
            {
              icon: Send,
              tone: "orange",
              label: "Applications",
              value: applications.length,
              hint: applications.length
                ? `${responseRate ?? 0}% got a reply`
                : "None sent yet",
            },
          ]}
        />
      </div>

      <div className={`grid gap-4 delay-300 *:min-w-0 lg:grid-cols-12 lg:gap-5 ${rise}`}>
        <ChartPanel
          id="scores-heading"
          title="Scores over time"
          className="lg:col-span-8"
          action={
            <Link href="/seeker/insights" className={more}>
              Insights
            </Link>
          }
          note={
            graded.length > 0 &&
            `${
              graded.length === 1
                ? "One graded attempt so far. The line starts with your second."
                : "Every graded attempt, oldest first."
            } The verified score is the code score scaled by authorship, and it is the one that ranks.`
          }
        >
          {graded.length > 1 ? (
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
          ) : graded.length ? (
            <FirstScore attempt={graded[0]} />
          ) : (
            <ChartEmpty
              action={
                <Button asChild variant="outline" className="h-11 px-5 text-sm">
                  <Link href="/jobs">Find a role to try</Link>
                </Button>
              }
            >
              No graded challenge yet. Take one for a role you like and the line starts
              here.
            </ChartEmpty>
          )}
        </ChartPanel>

        <ChartPanel
          id="stages-heading"
          title="Applications by stage"
          className="lg:col-span-4"
          centered
          action={
            applications.length > 0 && (
              <Link href="/seeker/applications" className={more}>
                Track all
              </Link>
            )
          }
          note={
            applications.length > 0 &&
            (responseRate
              ? `${responseRate}% got a reply${medianResponseHours == null ? "" : `, half of them within ${formatHours(medianResponseHours)}`}.`
              : "No company has replied yet. Each has seven days before it is marked a slow responder.")
          }
        >
          {applications.length ? (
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
          ) : (
            <ApplicationPath reached={graded.length ? 1 : 0} />
          )}
        </ChartPanel>
      </div>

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
          <ChartEmpty
            action={
              <Button asChild variant="outline" className="h-11 px-5 text-sm">
                <Link href="/seeker/profile/edit#skills-roles">Add your skills</Link>
              </Button>
            }
          >
            No skills on your profile yet. Add the ones you claim in settings, then let a
            graded challenge turn each into a score.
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
          // Seven rows, then the list scrolls under its own header.
          <div className="max-h-[33rem] overflow-y-auto overscroll-contain">
            <div
              aria-hidden
              className={`${attemptGrid} sticky top-0 z-10 hidden rounded-xl bg-secondary px-3 py-2.5 text-xs font-semibold text-muted-foreground xl:grid`}
            >
              <span>Challenge</span>
              <span className="text-center">Date</span>
              <span className="text-center">Time used</span>
              <span className="text-center">Integrity</span>
              <span className="text-center">Explain</span>
              <span className="text-center">Code</span>
              <span className="text-center">Authorship</span>
              <span className="text-center">Verified score</span>
            </div>
            <ul className="divide-y divide-border">
              {attempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className={`${attemptGrid} grid items-center py-3.5 transition-colors first:pt-0 last:pb-0 hover:bg-muted/50 xl:px-3 xl:first:pt-3.5 xl:last:pb-3.5`}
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
                    <IntegrityBadge attempt={attempt} className="mt-1.5 xl:hidden" />
                  </div>
                  <span className="hidden text-center text-sm text-muted-foreground tabular-nums xl:block">
                    {formatDay(attempt.submittedAt ?? attempt.startedAt)}
                  </span>
                  <span className="hidden text-center text-sm tabular-nums xl:block">
                    {timeUsed(attempt)}
                  </span>
                  <IntegrityBadge
                    attempt={attempt}
                    className="hidden justify-self-center xl:inline-flex"
                  />
                  {attempt.status === "evaluated" ? (
                    <>
                      <span className="hidden text-center text-sm tabular-nums xl:block">
                        {attempt.explain ?? "—"}
                      </span>
                      <span className="hidden text-center text-sm tabular-nums xl:block">
                        {attempt.codeScore ?? attempt.score}
                      </span>
                      <span className="hidden text-center text-sm tabular-nums xl:block">
                        {attempt.authorship ?? "—"}
                      </span>
                      <div className="flex items-center justify-end gap-3 xl:justify-center">
                        <span
                          aria-hidden
                          className="hidden h-2 flex-1 overflow-hidden rounded-full bg-chart-1/15 xl:block"
                        >
                          <span
                            className="block h-full rounded-full bg-chart-1 motion-safe:animate-grow"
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
                    <div className="flex justify-end xl:col-span-4 xl:justify-center">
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
          <ChartEmpty
            action={
              <Button asChild variant="outline" className="h-11 px-5 text-sm">
                <Link href="/jobs">Browse open roles</Link>
              </Button>
            }
          >
            You have not started a challenge. Open a role and its challenges are one click
            away.
          </ChartEmpty>
        )}
      </ChartPanel>
    </div>
  );
}

// Minutes from Start to Submit against the limit, rounded up: "18 / 30 min".
function timeUsed(attempt: Attempt) {
  if (!attempt.submittedAt) return "—";
  const minutes = Math.ceil(
    (attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 60_000,
  );
  return `${Math.min(minutes, attempt.timeLimitMinutes)} / ${attempt.timeLimitMinutes} min`;
}

// How the attempt went: AI allowed, ended for leaving, warnings or pastes, or clean.
function IntegrityBadge({
  attempt,
  className,
}: {
  attempt: Attempt;
  className?: string;
}) {
  const pastes =
    attempt.pastes > 0
      ? ` · ${attempt.pastes} paste${attempt.pastes === 1 ? "" : "s"}`
      : "";
  if (attempt.mode === "ai_allowed")
    return (
      <Badge variant="secondary" className={cn("w-fit", className)}>
        AI allowed
      </Badge>
    );
  if (attempt.endedEarly)
    return (
      <Badge variant="destructive" className={cn("w-fit", className)}>
        Ended early{pastes}
      </Badge>
    );
  if (attempt.warnings > 0 || attempt.pastes > 0)
    return (
      <Badge variant="warning" className={cn("w-fit", className)}>
        {attempt.warnings > 0
          ? `${attempt.warnings} of ${proctorStrikeLimit} warnings${pastes}`
          : pastes.slice(3)}
      </Badge>
    );
  return (
    <Badge variant="success" className={cn("w-fit", className)}>
      Clean
    </Badge>
  );
}
