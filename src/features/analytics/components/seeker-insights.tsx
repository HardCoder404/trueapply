import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Minus,
  Send,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ChartEmpty, ChartPanel } from "@/components/charts/chart-panel";
import { Eyebrow } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  bands,
  funnel,
  provenFrom,
  type BandKey,
  type Quadrant,
  type SkillInsight,
  type skillInsights,
} from "../insights";

type Insights = ReturnType<typeof skillInsights>;
type Applications = {
  total: number;
  responded: number;
  advanced: number;
  offers: number;
  medianResponseHours: number | null;
};

// One hue, light to dark, so a darker bar always means a better score.
const bandColor: Record<BandKey, string> = {
  strong: "var(--chart-step-5)",
  solid: "var(--chart-step-4)",
  developing: "var(--chart-step-2)",
  retake: "var(--chart-step-1)",
};
const bandLabel = Object.fromEntries(bands.map((b) => [b.key, b.label])) as Record<
  BandKey,
  string
>;

const jobsFor = (skill: string) => `/jobs?skill=${encodeURIComponent(skill)}`;
const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

function standing(skill: SkillInsight) {
  if (skill.peers <= 1) return "First one verified";
  if (skill.peers < 5) return `${skill.peers} people verified`;
  return `Top ${skill.topPercent}% of ${skill.peers}`;
}

// ---------- Readiness ----------

function headline({ ready, skills }: Insights) {
  if (!skills.length) return "No verified skills yet.";
  if (ready === skills.length)
    return `All ${skills.length} of your skills are ready to show.`;
  if (!ready) return `None of your ${skills.length} skills is proven yet.`;
  return `${ready} of ${skills.length} skills are ready to show.`;
}

function Figure({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Target;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-soft">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-semibold tabular-nums">{value}</p>
      </div>
    </div>
  );
}

// The first thing on the page: how many skills are proven, with every skill
// as a bar against the line where a score starts to count.
function Readiness({ insights }: { insights: Insights }) {
  const { skills, bandCounts } = insights;
  const best = skills[0];
  return (
    <section
      aria-labelledby="readiness-heading"
      className="gradient-ring grid gap-8 rounded-3xl bg-card p-5 shadow-soft sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <div className="flex flex-col">
        <Eyebrow as="h2" id="readiness-heading" className="self-start">
          Skill readiness
        </Eyebrow>
        <p className="mt-4 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
          {headline(insights)}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          A skill is ready once a graded challenge scores it {provenFrom} or more. That is
          what companies filter on when they look for people likely to pass.
        </p>

        <div
          role="img"
          aria-label={bands.map((b) => `${b.label} ${bandCounts[b.key]}`).join(", ")}
          className="mt-6 flex h-3 gap-0.5 overflow-hidden rounded-full bg-chart-grid"
        >
          {bands
            .filter((b) => bandCounts[b.key])
            .map((b) => (
              <span
                key={b.key}
                title={`${b.label}: ${bandCounts[b.key]}`}
                className="h-full basis-0"
                style={{ flexGrow: bandCounts[b.key], background: bandColor[b.key] }}
              />
            ))}
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {bands.map((b) => (
            <li key={b.key} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[3px]"
                style={{ background: bandColor[b.key] }}
              />
              <span className="text-muted-foreground">
                {b.label}
                <span className="sr-only">
                  {" "}
                  ({b.from === 0 ? "under 40" : `${b.from}+`})
                </span>
              </span>
              <span className="ml-auto font-semibold tabular-nums sm:ml-0">
                {bandCounts[b.key]}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <figure className="min-w-0">
        <figcaption className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Best score per skill</span>
          <span className="tabular-nums">0 – 100</span>
        </figcaption>
        <ul className="mt-3 space-y-3.5">
          {skills.map((skill) => (
            <li key={skill.skill}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-semibold">{skill.skill}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {bandLabel[skill.band]} ·{" "}
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    {skill.best}
                  </span>
                </span>
              </div>
              <div
                className="relative mt-1.5 h-2.5 rounded-full bg-chart-grid"
                title={`${skill.skill}: ${skill.best} of 100, ${standing(skill).toLowerCase()}`}
              >
                {skill.best > 0 && (
                  <span
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `max(0.625rem, ${skill.best}%)`,
                      background: bandColor[skill.band],
                    }}
                  />
                )}
                {/* The line a score has to reach to count as proven. */}
                <span
                  aria-hidden
                  className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground/25"
                  style={{ left: `${provenFrom}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden className="h-3 w-0.5 rounded-full bg-foreground/25" />
          The mark at {provenFrom} is where a skill counts as proven.
        </p>
      </figure>

      <div className="grid gap-2.5 sm:grid-cols-3 lg:col-span-2">
        <Figure
          icon={Target}
          label="Best skill"
          value={best ? `${best.skill} · ${best.best}` : "—"}
        />
        <Figure icon={Sparkles} label="Graded attempts" value={insights.attempts} />
        <Figure
          icon={TrendingUp}
          label="Improved on a retake"
          value={plural(insights.improved, "skill")}
        />
      </div>
    </section>
  );
}

// ---------- Skills against the market ----------

const boxes: Array<{ key: Quadrant; title: string; note: string; tone: string }> = [
  {
    key: "lead",
    title: "Lead with these",
    note: "Proven, and many open roles ask for them.",
    tone: "bg-accent/70",
  },
  {
    key: "fix",
    title: "Fix these first",
    note: "Asked for often, not proven yet.",
    tone: "bg-warning/60",
  },
  {
    key: "strength",
    title: "Strengths with fewer roles",
    note: "Proven, though fewer roles ask for them.",
    tone: "bg-secondary/70",
  },
  {
    key: "later",
    title: "Lower priority",
    note: "Not proven, and few roles ask for them.",
    tone: "bg-secondary/40",
  },
];

function Board({ board }: { board: Insights["board"] }) {
  return (
    <ChartPanel
      id="board-heading"
      title="Your skills and the market"
      className="lg:col-span-2"
      note={`Each chip shows your best score · open roles asking for it. Proven means ${provenFrom} or more; many roles means at least as many as your middle skill gets.`}
    >
      <div className="grid flex-1 gap-3 sm:grid-cols-2">
        {boxes.map((box) => (
          <div key={box.key} className={cn("flex flex-col rounded-2xl p-4", box.tone)}>
            <p className="font-semibold">{box.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{box.note}</p>
            {board[box.key].length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {board[box.key].map((skill) => (
                  <li key={skill.skill}>
                    <Link
                      href={jobsFor(skill.skill)}
                      className="inline-flex h-8 items-center gap-2 rounded-full bg-card px-3 text-sm font-medium shadow-soft ring-1 ring-border transition-colors hover:ring-ring"
                      title={`${skill.skill}: ${skill.best} of 100, ${plural(skill.openings, "open role")}`}
                    >
                      {skill.skill}
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {skill.best} · {skill.openings}
                        <span className="sr-only"> open roles</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">None right now.</p>
            )}
          </div>
        ))}
      </div>
    </ChartPanel>
  );
}

function FixFirst({ skills }: { skills: SkillInsight[] }) {
  return (
    <ChartPanel
      id="fix-heading"
      title="Worth fixing first"
      note="Open roles that ask for each, with the median of their pay bands."
    >
      {skills.length ? (
        <ol className="flex flex-1 flex-col gap-2.5">
          {skills.map((skill, index) => (
            <li key={skill.skill}>
              <Link
                href={jobsFor(skill.skill)}
                className="group flex items-center gap-3 rounded-2xl border border-border p-3 transition-colors hover:border-ring/60 hover:bg-accent/40"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-white tabular-nums">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{skill.skill}</span>
                  <span className="block text-xs text-muted-foreground">
                    {plural(skill.openings, "role")}
                    {skill.medianLakhs != null &&
                      ` · median ₹${skill.medianLakhs}L`} ·{" "}
                    <span className="whitespace-nowrap">best {skill.best}</span>
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
          <li className="mt-auto pt-1">
            <Button asChild variant="outline" className="h-10 w-full text-sm">
              <Link
                href={`/seeker/coach?q=${encodeURIComponent(
                  `Which should I work on first: ${skills.map((s) => s.skill).join(", ")}?`,
                )}`}
              >
                <Sparkles aria-hidden />
                Ask the coach where to start
              </Link>
            </Button>
          </li>
        </ol>
      ) : (
        <ChartEmpty>
          Every skill that open roles ask for is already proven. Lead with them when you
          apply.
        </ChartEmpty>
      )}
    </ChartPanel>
  );
}

// ---------- Applications ----------

function Funnel({ applications }: { applications: Applications }) {
  const steps = funnel(applications);
  const top = Math.max(1, steps[0].value);
  const reply = applications.medianResponseHours;
  return (
    <ChartPanel
      id="funnel-heading"
      title="Where your applications go"
      action={
        <Link
          href="/seeker/applications"
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          Track all
        </Link>
      }
      note={
        reply == null
          ? "No company has replied yet. Replies usually come within a week."
          : `Half of the replies came within ${reply < 48 ? `${reply} h` : `${Math.round(reply / 24)} days`}.`
      }
    >
      {applications.total ? (
        <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.label} className="relative rounded-2xl bg-secondary/60 p-4">
              <p className="text-sm text-muted-foreground">{step.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                {step.value}
              </p>
              <div className="mt-3 h-2 rounded-full bg-card">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: step.value ? `max(0.5rem, ${(step.value / top) * 100}%)` : 0,
                    background: `var(--chart-step-${5 - index})`,
                  }}
                />
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                {index === 0 ? (
                  <>
                    <Send className="size-3" aria-hidden />
                    Sent in all
                  </>
                ) : step.ofPrevious == null ? (
                  <>
                    <Minus className="size-3" aria-hidden />
                    Nothing to compare yet
                  </>
                ) : (
                  <>
                    <ArrowDownRight className="size-3" aria-hidden />
                    {step.ofPrevious}% of the step before
                  </>
                )}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <ChartEmpty
          action={
            <Button asChild className="h-10 px-4 text-sm">
              <Link href="/jobs">Find a role</Link>
            </Button>
          }
        >
          Apply to a role and this shows how far each application gets.
        </ChartEmpty>
      )}
    </ChartPanel>
  );
}

// ---------- Attempts ----------

// Every graded attempt at one skill as a dot on a 0–100 scale, oldest left.
function Attempts({ skill }: { skill: SkillInsight }) {
  const points = skill.attempts;
  const width = 160;
  const height = 36;
  const x = (index: number) =>
    points.length === 1 ? width / 2 : 6 + (index * (width - 12)) / (points.length - 1);
  const y = (value: number) => height - 5 - (value / 100) * (height - 10);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-9 w-40 overflow-visible"
      role="img"
      aria-label={`${skill.skill} attempts: ${points.map((p) => `${p.label} ${p.value}`).join(", ")}`}
    >
      <line
        x1={0}
        x2={width}
        y1={y(provenFrom)}
        y2={y(provenFrom)}
        className="stroke-chart-grid"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {points.length > 1 && (
        <polyline
          points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")}
          fill="none"
          stroke="var(--chart-step-3)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(p.value)}
          r={4}
          fill="var(--chart-step-4)"
          stroke="var(--card)"
          strokeWidth={2}
        >
          <title>{`${p.label}: ${p.value}`}</title>
        </circle>
      ))}
    </svg>
  );
}

function Change({ value }: { value: number | null }) {
  if (value == null) return <span className="text-muted-foreground">One attempt</span>;
  if (value === 0) return <span className="text-muted-foreground">No change</span>;
  const Icon = value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-semibold tabular-nums",
        value > 0 ? "text-success-foreground" : "text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {value > 0 ? "+" : ""}
      {value}
    </span>
  );
}

function AttemptTable({ skills }: { skills: SkillInsight[] }) {
  const tried = skills.filter((skill) => skill.attempts.length);
  if (!tried.length) return null;
  return (
    <ChartPanel
      id="attempts-heading"
      title="Every graded attempt"
      note="Oldest attempt on the left. The dashed line is 60. Your portfolio keeps the best score of each skill."
    >
      <ul className="divide-y divide-border md:hidden">
        {tried.map((skill) => (
          <li key={skill.skill} className="py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 font-semibold">
                {skill.skill}
                <span className="block text-xs font-normal text-muted-foreground">
                  {plural(skill.attempts.length, "attempt")} · {standing(skill)}
                </span>
              </p>
              <span className="shrink-0 text-lg font-bold tabular-nums">
                {skill.best}
                <span className="text-xs font-normal text-muted-foreground"> / 100</span>
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <Attempts skill={skill} />
              <Change value={skill.change} />
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="pb-2 font-medium">Skill</th>
              <th className="pb-2 font-medium">Attempts</th>
              <th className="pb-2 font-medium">First to last</th>
              <th className="pb-2 font-medium">Standing</th>
              <th className="pb-2 text-right font-medium">Best</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tried.map((skill) => (
              <tr key={skill.skill}>
                <td className="py-3 pr-4 font-semibold">
                  {skill.skill}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {plural(skill.attempts.length, "attempt")} · last{" "}
                    {skill.attempts.at(-1)!.label}
                  </span>
                </td>
                <td className="py-3 pr-4">
                  <Attempts skill={skill} />
                </td>
                <td className="py-3 pr-4">
                  <Change value={skill.change} />
                </td>
                <td className="py-3 pr-4 text-muted-foreground">{standing(skill)}</td>
                <td className="py-3 text-right">
                  <span className="inline-flex items-baseline gap-1">
                    <span className="text-lg font-bold tabular-nums">{skill.best}</span>
                    <span className="text-xs text-muted-foreground">/ 100</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartPanel>
  );
}

export function SeekerInsights({
  insights,
  applications,
}: {
  insights: Insights;
  applications: Applications;
}) {
  return (
    <div className="space-y-5">
      {insights.skills.length > 0 && <Readiness insights={insights} />}
      {insights.skills.length > 0 && (
        <div className="grid gap-5 *:min-w-0 lg:grid-cols-3">
          <Board board={insights.board} />
          <FixFirst skills={insights.fixFirst} />
        </div>
      )}
      <Funnel applications={applications} />
      <AttemptTable skills={insights.skills} />
    </div>
  );
}
