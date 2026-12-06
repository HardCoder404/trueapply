import {
  ArrowUpRight,
  BriefcaseBusiness,
  Code2,
  FolderGit2,
  GraduationCap,
  UserPen,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { connection } from "next/server";
import type { ReactNode } from "react";

import type { EducationEntry, ExperienceEntry, ProjectEntry } from "@/db/schema";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { cn } from "@/lib/utils";

import {
  employmentLabels,
  formatMonth,
  formatRange,
  formatSpan,
  monthsBetween,
  newestFirst,
  projectShotUrl,
  workplaceLabels,
} from "../../background";
import { EducationEditor, ExperienceEditor, ProjectEditor } from "./editors";
import { MoreText, SkillLine } from "./more-text";
import { OrgLogo } from "./org-logo";

// Everything in these sections is the person's own account. The tag says so,
// next to skills that the platform did check.
// Marks what the person wrote about themselves, as opposed to the graded
// scores. Amber so it reads as a caution, with the reason on hover or focus.
const note =
  "Added by the person and not checked by TrueApply, unlike skill scores, which come from graded challenges.";

// The note opens below the tag, to the left or, for a tag at the right edge
// of its row, to the right. Hidden, it takes no room at all, so it never
// widens the page.
export function SelfReported({ align = "start" }: { align?: "start" | "end" }) {
  return (
    <span className="group/tag relative inline-flex shrink-0 whitespace-nowrap">
      <span
        tabIndex={0}
        className="inline-flex h-6 cursor-help items-center gap-1 rounded-full bg-warning px-2.5 text-xs font-semibold text-warning-foreground ring-1 ring-warning-foreground/20 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <UserPen className="size-3.5" aria-hidden />
        Self-reported
        <span className="sr-only">: {note}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-full z-20 mt-2 hidden w-60 rounded-xl bg-ink px-3 py-2 text-xs leading-relaxed font-medium text-white shadow-soft group-focus-within/tag:block group-hover/tag:block",
          align === "end" ? "right-0" : "left-0",
        )}
      >
        {note}
      </span>
    </span>
  );
}

function Block({
  id,
  title,
  add,
  className,
  children,
}: {
  id: string;
  title: string;
  add?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id={`${id}-heading`} className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          <SelfReported />
        </div>
        {add}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const rows = "divide-y divide-border *:py-5 *:first:pt-0 *:last:pb-0";

function ExperienceItem({
  entry,
  editable,
}: {
  entry: ExperienceEntry;
  editable: boolean;
}) {
  const where = [entry.location, entry.workplace && workplaceLabels[entry.workplace]]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="flex gap-4">
      <OrgLogo domain={entry.domain}>
        <CompanyMark name={entry.company} shape="tile" />
      </OrgLogo>
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold">{entry.title}</p>
            <p className="text-sm">
              {entry.company} · {employmentLabels[entry.type]}
            </p>
            <p className="text-sm text-muted-foreground">
              {formatRange(entry.start, entry.end)} ·{" "}
              {formatSpan(monthsBetween(entry.start, entry.end))}
            </p>
            {where && <p className="text-sm text-muted-foreground">{where}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {entry.end === null && (
              <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                Present
              </span>
            )}
            {editable && <ExperienceEditor entry={entry} />}
          </div>
        </div>
        {entry.description && <MoreText text={entry.description} />}
        <SkillLine skills={entry.skills} />
      </div>
    </li>
  );
}

export function ExperienceSection({
  entries,
  editable = false,
}: {
  entries: ExperienceEntry[];
  editable?: boolean;
}) {
  if (!entries.length) return null;
  const add = editable ? <ExperienceEditor /> : undefined;
  return (
    <Block id="experience" title="Experience" add={add}>
      <ul className={rows}>
        {newestFirst(entries).map((entry) => (
          <ExperienceItem key={entry.id} entry={entry} editable={editable} />
        ))}
      </ul>
    </Block>
  );
}

export function EducationSection({
  entries,
  editable = false,
  className,
}: {
  entries: EducationEntry[];
  editable?: boolean;
  className?: string;
}) {
  if (!entries.length) return null;
  const add = editable ? <EducationEditor /> : undefined;
  return (
    <Block id="education" title="Education" add={add} className={className}>
      <ul className={rows}>
        {newestFirst(entries).map((entry) => {
          const range = formatRange(entry.start, entry.end, "Now");
          return (
            <li key={entry.id} className="flex gap-4">
              <OrgLogo domain={entry.domain}>
                <span
                  aria-hidden
                  className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-muted-foreground"
                >
                  <GraduationCap className="size-5" />
                </span>
              </OrgLogo>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{entry.school}</p>
                    <p className="text-sm">
                      {[entry.degree, entry.field].filter(Boolean).join(", ")}
                    </p>
                    {range && <p className="text-sm text-muted-foreground">{range}</p>}
                  </div>
                  {editable && <EducationEditor entry={entry} />}
                </div>
                {entry.grade && <p className="text-sm">Grade: {entry.grade}</p>}
                {entry.description && <MoreText text={entry.description} />}
              </div>
            </li>
          );
        })}
      </ul>
    </Block>
  );
}

export function ProjectsSection({
  entries,
  userId,
  editable = false,
  className,
}: {
  entries: ProjectEntry[];
  userId: string;
  editable?: boolean;
  className?: string;
}) {
  if (!entries.length) return null;
  const add = editable ? <ProjectEditor /> : undefined;
  return (
    <Block id="projects" title="Projects" add={add} className={className}>
      <ul className="space-y-4">
        {newestFirst(entries).map((entry) => {
          const shot = projectShotUrl(userId, entry);
          const range = !entry.start
            ? null
            : entry.end === entry.start
              ? formatMonth(entry.start)
              : formatRange(entry.start, entry.end);
          return (
            <li
              key={entry.id}
              className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-[13rem_minmax(0,1fr)]"
            >
              <span className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-[linear-gradient(135deg,#dbe4ff,#e9dbff_55%,#ffd9ee)] text-3xl font-bold text-primary/70">
                {shot ? (
                  <Image
                    src={shot}
                    alt={`${entry.name} screenshot`}
                    fill
                    unoptimized
                    sizes="(min-width: 640px) 13rem, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <span aria-hidden>{entry.name.trim().charAt(0).toUpperCase()}</span>
                )}
              </span>
              <div className="min-w-0 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-pretty">{entry.name}</p>
                    {range && <p className="text-sm text-muted-foreground">{range}</p>}
                  </div>
                  {editable && <ProjectEditor entry={entry} shot={shot} />}
                </div>
                {entry.description && <MoreText text={entry.description} />}
                <SkillLine skills={entry.skills} />
                {(entry.url || entry.repoUrl) && (
                  <p className="flex flex-wrap gap-2">
                    {entry.url && (
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium hover:bg-secondary"
                      >
                        Live
                        <ArrowUpRight className="size-3.5" aria-hidden />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    )}
                    {entry.repoUrl && (
                      <a
                        href={entry.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium hover:bg-secondary"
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
        })}
      </ul>
    </Block>
  );
}

const starters: Record<
  "experience" | "education" | "projects",
  { title: string; icon: LucideIcon; text: string; needed?: boolean }
> = {
  experience: {
    title: "Experience",
    icon: BriefcaseBusiness,
    text: "Jobs and internships, with what you did in each.",
  },
  education: {
    title: "Education",
    icon: GraduationCap,
    text: "Your college or school. Needed for a complete profile and the blue tick.",
    needed: true,
  },
  projects: {
    title: "Projects",
    icon: FolderGit2,
    text: "Something you built, with a live link or the code.",
  },
};

// The sections still empty, side by side as small cards of one height,
// instead of a full-width strip each with a line of text in it.
export function BackgroundStarters({
  kinds,
}: {
  kinds: Array<"experience" | "education" | "projects">;
}) {
  if (!kinds.length) return null;
  return (
    <div
      className={cn(
        "grid gap-5",
        kinds.length === 2 && "sm:grid-cols-2",
        kinds.length === 3 && "sm:grid-cols-3",
      )}
    >
      {kinds.map((kind) => {
        const { title, icon: Icon, text, needed } = starters[kind];
        const add =
          kind === "experience" ? (
            <ExperienceEditor label="Add" />
          ) : kind === "education" ? (
            <EducationEditor label="Add" />
          ) : (
            <ProjectEditor label="Add" />
          );
        return (
          <section
            key={kind}
            id={kind}
            aria-labelledby={`${kind}-heading`}
            className={cn(
              "flex scroll-mt-24 flex-col rounded-3xl border bg-card p-5 shadow-soft sm:p-6",
              needed ? "border-warning-foreground/30" : "border-border",
            )}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl",
                  needed
                    ? "bg-warning text-warning-foreground"
                    : "bg-secondary text-muted-foreground",
                )}
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 id={`${kind}-heading`} className="font-bold tracking-tight">
                  {title}
                </h2>
                <p
                  className={cn(
                    "text-xs font-semibold",
                    needed ? "text-warning-foreground" : "text-muted-foreground",
                  )}
                >
                  {needed ? "Required" : "Optional"} · Self-reported
                </p>
              </div>
            </div>
            <p className="mt-3 flex-1 text-sm text-pretty text-muted-foreground">
              {text}
            </p>
            <div className="mt-4">{add}</div>
          </section>
        );
      })}
    </div>
  );
}

// The background on a public page. Durations of current roles run to today,
// so this part is rendered per request while the rest of the page is cached.
export async function PublicBackground({
  userId,
  experience,
  education,
  projects,
}: {
  userId: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
}) {
  await connection();
  if (!experience.length && !education.length && !projects.length) return null;
  return (
    <div className="space-y-5">
      <ExperienceSection entries={experience} />
      <EducationSection entries={education} />
      <ProjectsSection entries={projects} userId={userId} />
    </div>
  );
}
