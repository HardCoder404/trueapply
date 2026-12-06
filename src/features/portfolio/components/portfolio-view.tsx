import {
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  Gauge,
  GraduationCap,
  MapPin,
  Printer,
  Sparkles,
  Target,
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

// The page is one grid of tiles: twelve columns from 1280px, two on a tablet
// or small laptop, one on a phone. Every row is filled edge to edge; a tile that may
// be missing hands its room to its neighbour.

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

export const tile = "relative overflow-hidden rounded-3xl p-6";
export const cardTile = cn(tile, "border border-border bg-card shadow-soft");
const softGradient = "bg-[linear-gradient(135deg,#dbe4ff,#e9dbff_55%,#ffd9ee)]";

function Label({ icon: Icon, children }: { icon?: typeof Target; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase opacity-70">
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {children}
    </span>
  );
}

export type PortfolioProps = {
  userId: string;
  name: string;
  handle: string;
  photo: string | null;
  cover: string | null;
  verified: boolean;
  headline: string | null;
  position: string | null;
  location: string | null;
  facts: string[];
  roles: string[];
  links: Array<{ label: string; href: string }>;
  bio: string | null;
  scores: SkillScore[];
  claimed: string[];
  graded: number;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
  job: ExperienceEntry | null;
  worked: number;
};

export function PortfolioBento(props: PortfolioProps) {
  const firstName = props.name.trim().split(/\s+/)[0] || props.name;
  const hasExperience = props.experience.length > 0;
  const hasEducation = props.education.length > 0;
  const projects = newestFirst(props.projects);

  return (
    <article className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
      <Identity {...props} />
      <BestScore scores={props.scores} />
      <NowTile job={props.job} position={props.position} location={props.location} />
      <OpenTo roles={props.roles} facts={props.facts} />
      <Numbers
        scores={props.scores}
        graded={props.graded}
        worked={props.worked}
        projects={props.projects.length}
      />

      <SkillsTile
        firstName={firstName}
        scores={props.scores}
        claimed={props.claimed}
        wide={!props.bio}
      />
      {props.bio && <About firstName={firstName} bio={props.bio} />}

      {projects.length > 0 && (
        <div id="projects" className="contents">
          {projects.map((entry, index) => (
            <ProjectTile
              key={entry.id}
              userId={props.userId}
              entry={entry}
              // A lone project, or the odd one out at the end, takes the whole row.
              wide={index === projects.length - 1 && projects.length % 2 === 1}
            />
          ))}
        </div>
      )}

      {(hasExperience || hasEducation) && (
        <JourneyTile experience={props.experience} education={props.education} />
      )}
      <HowScored handle={props.handle} wide={!hasExperience && !hasEducation} />
    </article>
  );
}

// ---------- Top row ----------

function Identity(props: PortfolioProps) {
  return (
    <section
      aria-label="Who this is"
      className={cn(
        tile,
        "isolate flex min-h-80 flex-col bg-brand p-6 text-white sm:p-8 md:col-span-2 xl:col-span-6 xl:row-span-2",
      )}
    >
      {props.cover && (
        <Image
          src={props.cover}
          alt=""
          fill
          unoptimized
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="-z-10 object-cover"
        />
      )}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(20_16_40/0.15),rgb(20_16_40/0.75))]"
      />

      <div className="flex items-start justify-between gap-3">
        <span className="relative grid size-20 place-items-center overflow-hidden rounded-2xl bg-white/20 text-3xl font-bold ring-4 ring-white/25 backdrop-blur sm:size-24">
          {props.photo ? (
            <Image src={props.photo} alt="" fill sizes="96px" className="object-cover" />
          ) : (
            props.name.trim().charAt(0).toUpperCase()
          )}
        </span>
        <Link
          href={`/u/${props.handle}/cv`}
          className="inline-flex h-9 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/25"
        >
          <Printer className="size-4" aria-hidden />
          Printable CV
        </Link>
      </div>

      <div className="mt-auto pt-10">
        <h1 className="flex flex-wrap items-center gap-x-3 text-4xl font-bold tracking-tight sm:text-5xl">
          {props.name}
          {props.verified && <VerifiedTick className="size-8 sm:size-9" />}
        </h1>
        {props.headline && (
          <p className="mt-2 max-w-xl text-lg text-pretty text-white/85">
            {props.headline}
          </p>
        )}
        {props.links.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {props.links.map((link) => (
              <li key={link.label} className="flex">
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
                >
                  {link.label}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Ring({ value }: { value: number }) {
  const r = 50;
  const around = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 120 120" className="size-28 shrink-0 -rotate-90" aria-hidden>
      <defs>
        <linearGradient id="best-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c8cff" />
          <stop offset="100%" stopColor="#d77bff" />
        </linearGradient>
      </defs>
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="rgb(255 255 255 / 0.12)"
        strokeWidth="10"
      />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke="url(#best-ring)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={around}
        strokeDashoffset={around * (1 - value / 100)}
      />
    </svg>
  );
}

function BestScore({ scores }: { scores: SkillScore[] }) {
  const best = scores[0];
  return (
    <section
      aria-label="Best verified score"
      className={cn(tile, "ink-panel xl:col-span-3")}
    >
      <Label icon={Sparkles}>Best score</Label>
      {best ? (
        <div className="mt-4 flex items-center gap-4">
          <div className="relative">
            <Ring value={best.score} />
            <p className="absolute inset-0 grid place-items-center text-3xl font-bold tabular-nums">
              {best.score}
            </p>
          </div>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 text-lg font-semibold">
              {best.skill}
              {best.mode === "ai_allowed" && <AiTag />}
            </p>
            <p className="text-sm text-white/60">out of 100</p>
            <p className="mt-2 text-xs text-white/60">
              Verified {formatDate(best.verifiedAt)}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-white/70">No skill graded yet.</p>
      )}
    </section>
  );
}

function NowTile({
  job,
  position,
  location,
}: {
  job: ExperienceEntry | null;
  position: string | null;
  location: string | null;
}) {
  return (
    <section aria-label="Works now" className={cn(cardTile, "xl:col-span-3")}>
      <Label icon={BriefcaseBusiness}>{job ? "Works at" : "Right now"}</Label>
      {job ? (
        <div className="mt-4 flex items-center gap-3">
          <OrgLogo domain={job.domain} className="size-14 rounded-2xl">
            <CompanyMark
              name={job.company}
              shape="tile"
              className="size-14 rounded-2xl text-xl"
            />
          </OrgLogo>
          <div className="min-w-0">
            <p className="font-semibold">{job.company}</p>
            <p className="text-sm text-muted-foreground">{job.title}</p>
            {job.start && (
              <p className="text-xs text-muted-foreground">
                Since {formatMonth(job.start)} · {span(monthsBetween(job.start, null))}
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-4 font-semibold text-pretty">{position || "Open to work"}</p>
      )}
      {location && (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4" aria-hidden />
          {location}
        </p>
      )}
    </section>
  );
}

function OpenTo({ roles, facts }: { roles: string[]; facts: string[] }) {
  // Without roles, the tile says how the person likes to work instead.
  const chips = roles.length ? roles : facts;
  return (
    <section aria-label="Open to" className={cn(tile, "bg-accent xl:col-span-3")}>
      <Label icon={Target}>{roles.length ? "Open to" : "Looking for"}</Label>
      <ul className="mt-4 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li
            key={chip}
            className="rounded-full bg-card px-3 py-1.5 text-sm font-medium shadow-soft"
          >
            {chip}
          </li>
        ))}
        {!chips.length && (
          <li className="text-sm text-muted-foreground">Any good role</li>
        )}
      </ul>
      {roles.length > 0 && facts.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">{facts.join(" · ")}</p>
      )}
    </section>
  );
}

function Numbers({
  scores,
  graded,
  worked,
  projects,
}: {
  scores: SkillScore[];
  graded: number;
  worked: number;
  projects: number;
}) {
  const ready = scores.filter((s) => s.score >= proven).length;
  const figures = [
    { label: "Skills proven", value: `${ready}/${scores.length}` },
    { label: "Challenges graded", value: graded },
    worked
      ? { label: "Experience", value: span(worked) }
      : { label: "Projects", value: projects },
  ];
  return (
    <section
      aria-labelledby="numbers-heading"
      className={cn(tile, "flex flex-col bg-secondary xl:col-span-3")}
    >
      <h2 id="numbers-heading">
        <Label icon={Gauge}>In numbers</Label>
      </h2>
      <dl className="mt-auto grid grid-cols-3 items-end gap-3 pt-4">
        {figures.map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse">
            <dt className="mt-1 text-xs leading-tight text-muted-foreground">
              {figure.label}
            </dt>
            <dd className="text-2xl font-bold tracking-tight tabular-nums">
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ---------- Skills ----------

// One spoke per skill, the score as distance from the middle. The dashed ring
// is the line at 60.
function Radar({ scores }: { scores: SkillScore[] }) {
  const size = 300;
  const mid = size / 2;
  const reach = 105;
  const at = (i: number, value: number) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / scores.length;
    const r = (value / 100) * reach;
    return [mid + r * Math.cos(angle), mid + r * Math.sin(angle), angle] as const;
  };
  const ring = (value: number) =>
    scores.map((_, i) => at(i, value).slice(0, 2).join(",")).join(" ");
  const shape = scores.map((s, i) => at(i, s.score).slice(0, 2).join(",")).join(" ");

  return (
    <svg
      viewBox={`-60 -20 ${size + 120} ${size + 40}`}
      className="mx-auto w-full max-w-sm text-muted-foreground"
      role="img"
      aria-label="Skill scores on a radar, one spoke per skill"
    >
      {[20, 40, 80, 100].map((value) => (
        <polygon
          key={value}
          points={ring(value)}
          fill="none"
          stroke="var(--chart-grid)"
        />
      ))}
      <polygon
        points={ring(proven)}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity="0.6"
      />
      {scores.map((s, i) => {
        const [x, y] = at(i, 100);
        return (
          <line key={s.id} x1={mid} y1={mid} x2={x} y2={y} stroke="var(--chart-grid)" />
        );
      })}
      <polygon
        points={shape}
        fill="var(--chart-step-4)"
        fillOpacity="0.22"
        stroke="var(--chart-step-5)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {scores.map((s, i) => {
        const [x, y] = at(i, s.score);
        const [lx, ly, angle] = at(i, 120);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        return (
          <g key={s.id}>
            <circle
              cx={x}
              cy={y}
              r="5"
              fill="var(--chart-step-5)"
              stroke="var(--card)"
              strokeWidth="2"
            >
              <title>{`${s.skill}: ${s.score}`}</title>
            </circle>
            <text
              x={lx}
              y={ly}
              dy={sin > 0.5 ? "0.9em" : sin < -0.5 ? "-0.2em" : "0.35em"}
              textAnchor={cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle"}
              className="fill-current text-[13px] font-medium"
            >
              {s.skill}
            </text>
          </g>
        );
      })}
      <text
        x={mid + 4}
        y={mid - (proven / 100) * reach - 4}
        className="fill-current text-[10px]"
      >
        60
      </text>
    </svg>
  );
}

function SkillsTile({
  firstName,
  scores,
  claimed,
  wide,
}: {
  firstName: string;
  scores: SkillScore[];
  claimed: string[];
  wide: boolean;
}) {
  const graded = new Set(scores.map((s) => s.skill.toLowerCase()));
  const listed = claimed.filter((skill) => !graded.has(skill.toLowerCase()));
  // A radar needs three spokes with something on them to have a shape.
  const radar = scores.slice(0, 8);
  const showRadar = radar.filter((s) => s.score > 0).length >= 3;

  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className={cn(
        cardTile,
        "scroll-mt-24 md:col-span-2",
        wide ? "xl:col-span-12" : "xl:col-span-8",
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Label>Graded skills</Label>
          <h2 id="skills-heading" className="mt-1 text-xl font-bold tracking-tight">
            What {firstName} has proven
          </h2>
        </div>
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden className="h-3 w-px bg-foreground/60" />
          60 and up counts as proven
        </p>
      </div>

      <div
        className={cn(
          "mt-5 grid gap-6",
          showRadar && "md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center",
        )}
      >
        {showRadar && <Radar scores={radar} />}
        {scores.length > 0 ? (
          <ul
            className={cn(
              "grid gap-x-8 gap-y-3.5",
              !showRadar && "sm:grid-cols-2",
              !showRadar && wide && "xl:grid-cols-3",
            )}
          >
            {scores.map((s) => {
              const tone = band(s.score);
              return (
                <li key={s.id}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium">
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: tone.color }}
                      />
                      <span className="truncate">{s.skill}</span>
                      {s.mode === "ai_allowed" && <AiTag />}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      <span className="font-semibold text-foreground tabular-nums">
                        {s.score}
                      </span>{" "}
                      · {tone.label}
                    </span>
                  </div>
                  <div className="relative mt-1.5 h-1.5 rounded-full bg-chart-grid">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${s.score}%`, background: tone.color }}
                    />
                    <span
                      aria-hidden
                      className="absolute -top-0.5 h-2.5 w-px bg-foreground/60"
                      style={{ left: `${proven}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No skill graded yet.</p>
        )}
      </div>

      {listed.length > 0 && (
        <div className="mt-6 border-t border-border pt-4">
          <p className="text-sm font-semibold">
            Also lists{" "}
            <span className="font-normal text-muted-foreground">
              · named by {firstName}, not graded yet
            </span>
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {listed.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-dashed border-border px-3 py-1 text-sm text-muted-foreground"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>
      )}
      {scores.some((s) => s.mode === "ai_allowed") && (
        <p className="mt-4 text-xs text-muted-foreground">
          Scores tagged AI were earned with AI tools allowed and grade review and
          judgment.
        </p>
      )}
    </section>
  );
}

function About({ firstName, bio }: { firstName: string; bio: string }) {
  return (
    <section
      aria-labelledby="about-heading"
      className={cn(tile, softGradient, "flex flex-col md:col-span-2 xl:col-span-4")}
    >
      <Label>About</Label>
      <h2 id="about-heading" className="mt-1 text-xl font-bold tracking-tight">
        Meet {firstName}
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-pretty whitespace-pre-line text-foreground/85">
        {bio}
      </p>
      <span
        aria-hidden
        className="pointer-events-none mt-auto self-end pt-6 font-serif text-[9rem] leading-[0.5] text-primary/20"
      >
        ”
      </span>
    </section>
  );
}

// ---------- Projects ----------

function ProjectTile({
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
    <section
      aria-label={`Project: ${entry.name}`}
      className={cn(
        "group overflow-hidden rounded-3xl border border-border bg-card shadow-soft md:col-span-2",
        wide
          ? "xl:col-span-12 xl:grid xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]"
          : "xl:col-span-6",
      )}
    >
      <span
        className={cn(
          "relative grid aspect-video w-full place-items-center overflow-hidden text-6xl font-bold text-primary/50",
          softGradient,
          wide && "xl:aspect-auto xl:h-full xl:min-h-72",
        )}
      >
        {shot ? (
          <Image
            src={shot}
            alt={`${entry.name} screenshot`}
            fill
            unoptimized
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        ) : (
          <span aria-hidden>{entry.name.trim().charAt(0).toUpperCase()}</span>
        )}
      </span>
      <div className="space-y-3 p-6">
        <div className="flex items-center justify-between gap-3">
          <Label>Project{range && ` · ${range}`}</Label>
          <SelfReported align="end" />
        </div>
        <h2 className="text-lg font-semibold text-pretty">{entry.name}</h2>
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
    </section>
  );
}

// ---------- Experience, education, scoring ----------

type Stop =
  | {
      kind: "job";
      id: string;
      start: string | null;
      end: string | null;
      entry: ExperienceEntry;
    }
  | {
      kind: "school";
      id: string;
      start: string | null;
      end: string | null;
      entry: EducationEntry;
    };

// Work and study on one line, newest first.
function JourneyTile({
  experience,
  education,
}: {
  experience: ExperienceEntry[];
  education: EducationEntry[];
}) {
  const stops = newestFirst<Stop>([
    ...experience.map((entry) => ({
      kind: "job" as const,
      id: entry.id,
      start: entry.start,
      end: entry.end,
      entry,
    })),
    ...education.map((entry) => ({
      kind: "school" as const,
      id: entry.id,
      start: entry.start,
      end: entry.end,
      entry,
    })),
  ]);
  return (
    <section
      id="experience"
      aria-labelledby="journey-heading"
      className={cn(cardTile, "scroll-mt-24 md:col-span-2 xl:col-span-7")}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label>Journey</Label>
          <h2 id="journey-heading" className="mt-1 text-xl font-bold tracking-tight">
            Work and study
          </h2>
        </div>
        <SelfReported align="end" />
      </div>
      <ol className="mt-6">
        {stops.map((stop, index) => {
          const last = index === stops.length - 1;
          return (
            <li key={stop.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4">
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
              <div className={cn("min-w-0 space-y-2", !last && "pb-7")}>
                {stop.kind === "job" ? (
                  <JobStop entry={stop.entry} />
                ) : (
                  <SchoolStop entry={stop.entry} />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function JobStop({ entry }: { entry: ExperienceEntry }) {
  const where = [entry.location, entry.workplace && workplaceLabels[entry.workplace]]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <div>
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {entry.title}
          {!entry.end && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-primary">
              Now
            </span>
          )}
        </p>
        <p className="text-sm">
          {entry.company} · {employmentLabels[entry.type]}
        </p>
        <p className="text-sm text-muted-foreground">
          {formatRange(entry.start, entry.end)} ·{" "}
          {span(monthsBetween(entry.start, entry.end))}
          {where && ` · ${where}`}
        </p>
      </div>
      {entry.description && <MoreText text={entry.description} />}
      <SkillLine skills={entry.skills} />
    </>
  );
}

function SchoolStop({ entry }: { entry: EducationEntry }) {
  return (
    <>
      <div>
        <p className="font-semibold">{entry.school}</p>
        <p className="text-sm">
          {[entry.degree, entry.field].filter(Boolean).join(", ") || "Education"}
        </p>
        <p className="text-sm text-muted-foreground">
          {[
            formatRange(entry.start, entry.end, "Now"),
            entry.grade && `Grade: ${entry.grade}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      {entry.description && <MoreText text={entry.description} />}
    </>
  );
}

const steps = [
  ["Timed work sample", "A real task in the skill, done against the clock."],
  ["Graded on a rubric", "Every answer is scored the same way, out of 100."],
  ["Explained live", "An explain-your-code round checks the work is theirs."],
] as const;

function HowScored({ handle, wide }: { handle: string; wide: boolean }) {
  return (
    <section
      aria-labelledby="scored-heading"
      className={cn(
        tile,
        "ink-panel flex flex-col md:col-span-2",
        wide ? "xl:col-span-12" : "xl:col-span-5",
      )}
    >
      <Label>On TrueApply</Label>
      <h2 id="scored-heading" className="mt-1 text-xl font-bold tracking-tight">
        How these scores are earned
      </h2>
      <ol className={cn("mt-5 grid gap-4 md:grid-cols-3", !wide && "xl:grid-cols-1")}>
        {steps.map(([title, text], index) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-semibold">
              {index + 1}
            </span>
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-sm text-white/65">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-6">
        <Link
          href={`/u/${handle}/cv`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-ink transition-opacity hover:opacity-90"
        >
          <Printer className="size-4" aria-hidden />
          Download the CV
        </Link>
      </div>
    </section>
  );
}
