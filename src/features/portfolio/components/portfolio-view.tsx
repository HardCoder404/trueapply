import {
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  GraduationCap,
  Printer,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { VerifiedTick } from "@/components/layout/verified-tick";
import type { EducationEntry, ExperienceEntry, ProjectEntry } from "@/db/schema";
import { AiTag } from "@/features/challenges/components/ai-tag";
import type { SkillScore } from "@/features/challenges/types";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import {
  employmentLabels,
  formatMonth,
  formatRange,
  formatSpan,
  monthsBetween,
  newestFirst,
  projectShotUrl,
  workplaceLabels,
} from "@/features/settings/background";
import { SelfReported } from "@/features/settings/components/background/background-sections";
import { MoreText, SkillLine } from "@/features/settings/components/background/more-text";
import { OrgLogo } from "@/features/settings/components/background/org-logo";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// Sixty is where a score counts as proven, the line the rest of the app draws.
const proven = 60;

// Keeps each number with its unit, so "2 yrs 1 mo" wraps between the pairs.
const span = (months: number) => formatSpan(months).replace(/ (?=yrs?|mos?)/g, " ");

function band(score: number) {
  if (score >= 80) return { label: "Strong", color: "var(--chart-step-5)" };
  if (score >= proven) return { label: "Solid", color: "var(--chart-step-4)" };
  if (score >= 40) return { label: "Developing", color: "var(--chart-step-2)" };
  return { label: "Early", color: "var(--chart-step-1)" };
}

// A heading for one part of the page, large, with a line saying what it is.
function Heading({
  id,
  kicker,
  title,
  aside,
}: {
  id: string;
  kicker: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          {kicker}
        </p>
        <h2
          id={id}
          className="mt-2 text-2xl font-bold tracking-tight text-balance sm:text-3xl"
        >
          {title}
        </h2>
      </div>
      {aside}
    </div>
  );
}

// ---------- Hero ----------

export type HeroProps = {
  name: string;
  handle: string;
  photo: string | null;
  cover: string | null;
  verified: boolean;
  headline: string | null;
  position: string | null;
  job: ExperienceEntry | null;
  facts: string[];
  roles: string[];
  links: Array<{ label: string; href: string }>;
  scores: SkillScore[];
  graded: number;
  worked: number;
};

export function PortfolioHero(props: HeroProps) {
  const { scores } = props;
  const best = scores[0];
  const ready = scores.filter((s) => s.score >= proven).length;
  const stats = [
    { label: "Skills proven", value: `${ready}/${scores.length}` },
    { label: "Challenges graded", value: props.graded },
    { label: "Experience", value: props.worked ? span(props.worked) : "—" },
  ];

  return (
    <header className="ink-panel rounded-[2rem] p-6 sm:p-10">
      {props.cover && (
        <Image
          src={props.cover}
          alt=""
          fill
          unoptimized
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-25"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,var(--ink)_35%,transparent)]"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex h-7 items-center gap-2 rounded-full bg-white/10 px-3 text-xs font-semibold text-white/80">
          <span aria-hidden className="size-1.5 rounded-full bg-emerald-400" />
          Skill portfolio on TrueApply
        </p>
        <Link
          href={`/u/${props.handle}/cv`}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          <Printer className="size-4" aria-hidden />
          Printable CV
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
        <div className="min-w-0">
          <span className="relative grid size-20 place-items-center overflow-hidden rounded-full bg-brand text-3xl font-bold text-white ring-4 ring-white/15 sm:size-24">
            {props.photo ? (
              <Image
                src={props.photo}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
              />
            ) : (
              props.name.trim().charAt(0).toUpperCase()
            )}
          </span>
          <h1 className="mt-5 flex flex-wrap items-center gap-x-3 text-4xl font-bold tracking-tight sm:text-6xl">
            {props.name}
            {props.verified && <VerifiedTick className="size-8 sm:size-10" />}
          </h1>
          {props.headline && (
            <p className="mt-3 max-w-2xl text-lg text-pretty text-white/75 sm:text-xl">
              {props.headline}
            </p>
          )}

          {props.job ? (
            <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-white/70">
              Now
              <span className="font-semibold text-white">{props.job.title}</span>
              at
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-2.5 py-1 font-semibold text-ink">
                <OrgLogo
                  domain={props.job.domain}
                  className="size-5 rounded-md border-0 bg-transparent"
                >
                  <CompanyMark
                    name={props.job.company}
                    shape="tile"
                    className="size-5 rounded-md text-[10px]"
                  />
                </OrgLogo>
                {props.job.company}
              </span>
            </p>
          ) : (
            props.position && (
              <p className="mt-5 text-sm text-white/70">{props.position}</p>
            )
          )}

          {props.facts.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-2 text-sm text-white/60">
              {props.facts.map((fact, index) => (
                <span key={fact}>
                  {index > 0 && (
                    <span aria-hidden className="mr-2">
                      ·
                    </span>
                  )}
                  {fact}
                </span>
              ))}
            </p>
          )}

          {(props.roles.length > 0 || props.links.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {props.roles.length > 0 && (
                <span className="mr-1 text-sm font-semibold text-white">Open to</span>
              )}
              {props.roles.map((role) => (
                <span
                  key={role}
                  className="rounded-full bg-white/10 px-3 py-1 text-sm text-white/90"
                >
                  {role}
                </span>
              ))}
              {props.links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-white/10"
                >
                  {link.label}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur">
          <p className="text-xs font-medium text-white/60">Best verified score</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-6xl font-bold tracking-tight tabular-nums">
              {best?.score ?? "—"}
            </span>
            <span className="text-sm text-white/60">/ 100</span>
          </p>
          {best && (
            <p className="mt-1 text-sm font-semibold">
              {best.skill}
              <span className="font-normal text-white/60">
                {" "}
                · {formatDate(best.verifiedAt)}
              </span>
            </p>
          )}
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse">
                <dt className="mt-0.5 text-[11px] leading-tight text-white/60">
                  {stat.label}
                </dt>
                <dd className="text-lg font-bold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </header>
  );
}

// ---------- About ----------

export function PortfolioAbout({ bio, firstName }: { bio: string; firstName: string }) {
  return (
    <section
      aria-labelledby="about-heading"
      className="grid gap-4 py-2 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10"
    >
      <Heading id="about-heading" kicker="About" title={`Meet ${firstName}`} />
      <p className="text-lg leading-relaxed text-pretty whitespace-pre-line text-foreground/85 sm:text-xl">
        {bio}
      </p>
    </section>
  );
}

// ---------- Skills ----------

// Three tiles to a row on a wide screen, on a six-column grid so a short last
// row still reaches the edge: one tile alone takes the row, two share it. On
// a tablet, two to a row and an odd last one takes both columns.
function tileSpan(index: number, count: number) {
  const left = count % 3;
  const inLastRow = index >= count - left;
  return cn(
    "lg:col-span-2",
    inLastRow && left === 1 && "lg:col-span-6",
    inLastRow && left === 2 && "lg:col-span-3",
    index === count - 1 && count % 2 === 1 && "sm:col-span-2",
  );
}

export function PortfolioSkills({
  firstName,
  scores,
  claimed,
}: {
  firstName: string;
  scores: SkillScore[];
  claimed: string[];
}) {
  const graded = new Set(scores.map((s) => s.skill.toLowerCase()));
  const strong = scores.filter((s) => s.score >= proven);
  const working = scores.filter((s) => s.score < proven);
  const listed = claimed.filter((skill) => !graded.has(skill.toLowerCase()));

  return (
    <section id="skills" aria-labelledby="skills-heading" className="scroll-mt-24">
      <Heading
        id="skills-heading"
        kicker="Graded skills"
        title={`What ${firstName} has proven`}
        aside={
          <p className="max-w-sm text-sm text-muted-foreground">
            Timed work samples graded against a rubric, then defended in an
            explain-your-code round. Out of 100.
          </p>
        }
      />

      {strong.length > 0 ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {strong.map((s, index) => {
            const tone = band(s.score);
            const alone = strong.length === 1;
            return (
              <li
                key={s.id}
                className={cn(
                  "relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-soft",
                  tileSpan(index, strong.length),
                  alone &&
                    "sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] sm:items-center sm:gap-x-8",
                )}
              >
                <span
                  aria-hidden
                  className="absolute -top-10 -right-10 size-32 rounded-full opacity-15 blur-2xl"
                  style={{ background: tone.color }}
                />
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-1.5 text-lg font-semibold">
                    {s.skill}
                    {s.mode === "ai_allowed" && <AiTag />}
                  </p>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                    style={{ background: tone.color }}
                  >
                    {tone.label}
                  </span>
                </div>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-gradient-brand text-6xl font-bold tracking-tight tabular-nums">
                    {s.score}
                  </span>
                  <span className="text-sm text-muted-foreground">/ 100</span>
                </p>
                <div
                  className={cn(alone && "sm:col-start-2 sm:row-span-2 sm:row-start-1")}
                >
                  <div className="mt-4 h-1.5 rounded-full bg-chart-grid">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${s.score}%`, background: tone.color }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Verified {formatDate(s.verifiedAt)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-6 rounded-3xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          No skill has reached {proven} yet. The attempts below are still graded and shown
          as they are.
        </p>
      )}

      {(working.length > 0 || listed.length > 0) && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {working.length > 0 && (
            <div
              className={cn(
                "rounded-3xl bg-secondary/60 p-5",
                !listed.length && "md:col-span-2",
              )}
            >
              <p className="text-sm font-semibold">Still working on</p>
              <p className="text-xs text-muted-foreground">
                Graded, below {proven} so far
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {working.map((s) => (
                  <li
                    key={s.id}
                    className="inline-flex h-8 items-center gap-2 rounded-full bg-card pr-1 pl-3 text-sm shadow-soft"
                  >
                    {s.skill}
                    {s.mode === "ai_allowed" && <AiTag />}
                    <span className="grid h-6 min-w-6 place-items-center rounded-full bg-secondary px-1.5 text-xs font-semibold tabular-nums">
                      {s.score}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {listed.length > 0 && (
            <div
              className={cn(
                "rounded-3xl border border-dashed border-border p-5",
                !working.length && "md:col-span-2",
              )}
            >
              <p className="text-sm font-semibold">Also lists</p>
              <p className="text-xs text-muted-foreground">
                Named by {firstName}, not graded yet
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {listed.map((skill) => (
                  <li
                    key={skill}
                    className="inline-flex h-8 items-center rounded-full border border-border px-3 text-sm text-muted-foreground"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {scores.some((s) => s.mode === "ai_allowed") && (
        <p className="mt-3 text-xs text-muted-foreground">
          Scores tagged AI were earned with AI tools allowed and grade review and
          judgment.
        </p>
      )}
    </section>
  );
}

// ---------- Selected work ----------

function ProjectCard({
  userId,
  entry,
  wide,
}: {
  userId: string;
  entry: ProjectEntry;
  wide: boolean;
}) {
  const shot = projectShotUrl(userId, entry);
  const range = !entry.start
    ? null
    : entry.end === entry.start
      ? formatMonth(entry.start)
      : formatRange(entry.start, entry.end);
  const linkClass =
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-medium transition-colors hover:bg-secondary";
  return (
    <li
      className={cn(
        "overflow-hidden rounded-3xl border border-border bg-card shadow-soft",
        wide && "md:col-span-2 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]",
      )}
    >
      <span className="relative grid aspect-video w-full place-items-center overflow-hidden bg-[linear-gradient(135deg,#dbe4ff,#e9dbff_55%,#ffd9ee)] text-5xl font-bold text-primary/60 md:h-full md:min-h-56">
        {shot ? (
          <Image
            src={shot}
            alt={`${entry.name} screenshot`}
            fill
            unoptimized
            sizes="(min-width: 768px) 40rem, 100vw"
            className="object-cover object-top"
          />
        ) : (
          <span aria-hidden>{entry.name.trim().charAt(0).toUpperCase()}</span>
        )}
      </span>
      <div className="space-y-3 p-5 sm:p-6">
        {range && <p className="text-xs font-medium text-muted-foreground">{range}</p>}
        <p className="text-lg font-semibold text-pretty">{entry.name}</p>
        {entry.description && <MoreText text={entry.description} />}
        <SkillLine skills={entry.skills} />
        {(entry.url || entry.repoUrl) && (
          <p className="flex flex-wrap gap-2 pt-1">
            {entry.url && (
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                See it live
                <ArrowUpRight className="size-3.5" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            {entry.repoUrl && (
              <a
                href={entry.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                <Code2 className="size-3.5" aria-hidden />
                Code
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
          </p>
        )}
      </div>
    </li>
  );
}

export function PortfolioWork({
  userId,
  projects,
}: {
  userId: string;
  projects: ProjectEntry[];
}) {
  const ordered = newestFirst(projects);
  return (
    <section id="projects" aria-labelledby="projects-heading" className="scroll-mt-24">
      <Heading
        id="projects-heading"
        kicker="Selected work"
        title="Things built"
        aside={<SelfReported align="end" />}
      />
      <ul className="mt-6 grid gap-5 md:grid-cols-2">
        {ordered.map((entry, index) => (
          <ProjectCard
            key={entry.id}
            userId={userId}
            entry={entry}
            // A lone project, or the odd one out at the end, takes the whole row.
            wide={index === ordered.length - 1 && ordered.length % 2 === 1}
          />
        ))}
      </ul>
    </section>
  );
}

// ---------- Journey ----------

type Stop =
  | {
      kind: "job";
      key: string;
      start: string | null;
      end: string | null;
      entry: ExperienceEntry;
    }
  | {
      kind: "school";
      key: string;
      start: string | null;
      end: string | null;
      entry: EducationEntry;
    };

// Work and study on one line, newest first, the way a portfolio tells it.
export function PortfolioJourney({
  experience,
  education,
}: {
  experience: ExperienceEntry[];
  education: EducationEntry[];
}) {
  const stops = newestFirst<Stop>([
    ...experience.map((entry) => ({
      kind: "job" as const,
      key: entry.id,
      start: entry.start,
      end: entry.end,
      entry,
    })),
    ...education.map((entry) => ({
      kind: "school" as const,
      key: entry.id,
      start: entry.start,
      end: entry.end,
      entry,
    })),
  ]);

  return (
    <section id="experience" aria-labelledby="journey-heading" className="scroll-mt-24">
      <Heading
        id="journey-heading"
        kicker="Journey"
        title="Work and study"
        aside={<SelfReported align="end" />}
      />
      <ol className="mt-6 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
        {stops.map((stop, index) => {
          const last = index === stops.length - 1;
          const range =
            stop.kind === "job"
              ? formatRange(stop.start, stop.end)
              : formatRange(stop.start, stop.end, "Now");
          return (
            <li
              key={stop.key}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:grid-cols-[9rem_auto_minmax(0,1fr)] sm:gap-x-6"
            >
              <p className="hidden pt-2.5 text-right text-sm text-muted-foreground sm:block">
                {range}
              </p>
              <div className="flex flex-col items-center">
                {stop.kind === "job" ? (
                  <OrgLogo domain={stop.entry.domain} className="size-11 rounded-xl">
                    <CompanyMark
                      name={stop.entry.company}
                      shape="tile"
                      className="size-11 rounded-xl text-base"
                    />
                  </OrgLogo>
                ) : (
                  <OrgLogo domain={stop.entry.domain} className="size-11 rounded-xl">
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"
                    >
                      <GraduationCap className="size-5" />
                    </span>
                  </OrgLogo>
                )}
                {!last && <span aria-hidden className="my-2 w-px flex-1 bg-border" />}
              </div>
              <div className={cn("min-w-0 space-y-2", !last && "pb-8")}>
                {stop.kind === "job" ? (
                  <JobStop entry={stop.entry} range={range} />
                ) : (
                  <SchoolStop entry={stop.entry} range={range} />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Kind({
  icon: Icon,
  children,
}: {
  icon: typeof BriefcaseBusiness;
  children: ReactNode;
}) {
  return (
    <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary uppercase">
      <Icon className="size-3.5" aria-hidden />
      {children}
    </p>
  );
}

function JobStop({ entry, range }: { entry: ExperienceEntry; range: string | null }) {
  const where = [entry.location, entry.workplace && workplaceLabels[entry.workplace]]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <Kind icon={BriefcaseBusiness}>
        {employmentLabels[entry.type]}
        {!entry.end && (
          <span className="ml-1 rounded-full bg-accent px-2 py-0.5 tracking-normal normal-case">
            Now
          </span>
        )}
      </Kind>
      <div>
        <p className="text-lg font-semibold">{entry.title}</p>
        <p className="text-sm">{entry.company}</p>
        <p className="text-sm text-muted-foreground">
          <span className="sm:hidden">{range} · </span>
          {span(monthsBetween(entry.start, entry.end))}
          {where && ` · ${where}`}
        </p>
      </div>
      {entry.description && <MoreText text={entry.description} />}
      <SkillLine skills={entry.skills} />
    </>
  );
}

function SchoolStop({ entry, range }: { entry: EducationEntry; range: string | null }) {
  return (
    <>
      <Kind icon={GraduationCap}>Education</Kind>
      <div>
        <p className="text-lg font-semibold">{entry.school}</p>
        <p className="text-sm">
          {[entry.degree, entry.field].filter(Boolean).join(", ")}
        </p>
        <p className="text-sm text-muted-foreground">
          {range && <span className="sm:hidden">{range}</span>}
          {range && entry.grade && <span className="sm:hidden"> · </span>}
          {entry.grade && `Grade: ${entry.grade}`}
        </p>
      </div>
      {entry.description && <MoreText text={entry.description} />}
    </>
  );
}
