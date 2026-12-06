import { z } from "zod";

import {
  employmentTypes,
  workplaceTypes,
  type EducationEntry,
  type ExperienceEntry,
  type ProjectEntry,
} from "@/db/schema";

export const employmentLabels: Record<ExperienceEntry["type"], string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  internship: "Internship",
  contract: "Contract",
  freelance: "Freelance",
};

export const workplaceLabels: Record<
  NonNullable<ExperienceEntry["workplace"]>,
  string
> = {
  on_site: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const maxEntries = 20;

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "2024-06" as a count of months, so two of them can be subtracted.
function monthIndex(month: string) {
  const [year, number] = month.split("-").map(Number);
  return year * 12 + (number - 1);
}

export function thisMonth(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonth(month: string) {
  const [year, number] = month.split("-").map(Number);
  return `${months[number - 1]} ${year}`;
}

// "Jun 2024 - Jul 2025", "Feb 2026 - Present", or just "2022 - 2026" when the
// entry is an education one and only the years matter.
export function formatRange(
  start: string | null,
  end: string | null,
  ongoing = "Present",
) {
  if (!start) return end ? formatMonth(end) : null;
  return `${formatMonth(start)} - ${end ? formatMonth(end) : ongoing}`;
}

// Both ends count, the way LinkedIn counts: Jun 2024 to Jul 2025 is 14 months.
export function monthsBetween(start: string, end: string | null, now = new Date()) {
  return Math.max(1, monthIndex(end ?? thisMonth(now)) - monthIndex(start) + 1);
}

// "1 yr 2 mos", "6 mos", "2 yrs".
export function formatSpan(total: number) {
  const years = Math.floor(total / 12);
  const rest = total % 12;
  const parts = [];
  if (years) parts.push(`${years} yr${years === 1 ? "" : "s"}`);
  if (rest) parts.push(`${rest} mo${rest === 1 ? "" : "s"}`);
  return parts.join(" ") || "1 mo";
}

// Time actually spent working: overlapping jobs count once, so a side
// contract during a full-time role does not double the total.
export function totalExperienceMonths(entries: ExperienceEntry[], now = new Date()) {
  const spans = entries
    .map((entry) => [monthIndex(entry.start), monthIndex(entry.end ?? thisMonth(now))])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let open: number[] | null = null;
  for (const [from, to] of spans) {
    if (open && from <= open[1] + 1) {
      open[1] = Math.max(open[1], to);
    } else {
      if (open) total += open[1] - open[0] + 1;
      open = [from, to];
    }
  }
  if (open) total += open[1] - open[0] + 1;
  return total;
}

// Ongoing first, then by when it started, newest first.
export function newestFirst<T extends { start: string | null; end: string | null }>(
  entries: T[],
) {
  const key = (entry: T) =>
    [entry.end === null ? 1 : 0, entry.start ?? entry.end ?? ""] as const;
  return [...entries].sort((a, b) => {
    const [aOpen, aStart] = key(a);
    const [bOpen, bStart] = key(b);
    return bOpen - aOpen || bStart.localeCompare(aStart);
  });
}

// The job they hold now, for the line under their name.
export function currentJob(entries: ExperienceEntry[]) {
  return newestFirst(entries).find((entry) => entry.end === null) ?? null;
}

// --- What the forms send -------------------------------------------------

const text = (max: number, error?: string) =>
  z
    .string()
    .trim()
    .max(max, error ?? `Keep it under ${max} characters`);
const optional = (max: number) => text(max).transform((value) => value || null);
const required = (max: number, error: string) => text(max).min(1, error);

const month = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .refine((value) => {
    const year = Number(value.slice(0, 4));
    return year >= 1960 && monthIndex(value) <= monthIndex(thisMonth());
  }, "Pick a month that has already started");
// A bare host name such as quesscorp.com or du.ac.in, nothing more.
export const domainPattern =
  /^(?=.{4,100}$)([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const domain = z
  .union([z.literal(""), z.string().trim().toLowerCase().regex(domainPattern)])
  .optional()
  .transform((value) => value || null);

const optionalMonth = z.union([z.literal(""), month]).transform((value) => value || null);

const link = z
  .union([
    z.literal(""),
    z
      .url({ protocol: /^https?$/, error: "Use a full link starting with https://" })
      .max(300),
  ])
  .transform((value) => value || null);

// Skills typed as one comma-separated line.
const skills = z
  .string()
  .max(600)
  .transform((value) =>
    [
      ...new Set(
        value
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),
      ),
    ].slice(0, 25),
  );

const endAfterStart = (value: { start: string | null; end: string | null }) =>
  !value.start || !value.end || value.end >= value.start;
const endError = { error: "The end can't be before the start", path: ["end"] };

export const experienceSchema = z
  .object({
    title: required(100, "Add your title"),
    company: required(100, "Add the company"),
    domain,
    type: z.enum(employmentTypes, { error: "Pick the kind of role" }),
    location: optional(100),
    workplace: z
      .union([z.literal(""), z.enum(workplaceTypes)])
      .transform((value) => value || null),
    start: month,
    current: z.literal("on").optional(),
    end: optionalMonth,
    description: optional(2000),
    skills,
  })
  .refine((value) => value.current || value.end, {
    error: "Add when it ended, or tick that you still work here",
    path: ["end"],
  })
  .transform(({ current, ...value }) => ({ ...value, end: current ? null : value.end }))
  .refine(endAfterStart, endError);

export const educationSchema = z
  .object({
    school: required(120, "Add the school or college"),
    domain,
    degree: required(100, "Add the degree or class"),
    field: optional(100),
    start: optionalMonth,
    end: optionalMonth,
    grade: optional(40),
    description: optional(1000),
  })
  .refine(endAfterStart, endError);

export const projectSchema = z
  .object({
    name: required(120, "Name the project"),
    start: optionalMonth,
    current: z.literal("on").optional(),
    end: optionalMonth,
    description: optional(2000),
    url: link,
    repoUrl: link,
    skills,
  })
  // Not ongoing and no end given: a one-month project.
  .transform(({ current, ...value }) => ({
    ...value,
    end: current ? null : (value.end ?? value.start),
  }))
  .refine(endAfterStart, endError);

export type Background = {
  experience: ExperienceEntry[];
  education: EducationEntry[];
  projects: ProjectEntry[];
};

export function projectShotUrl(userId: string, project: ProjectEntry) {
  return project.shotAt
    ? `/api/project-shot/${userId}/${project.id}/${project.shotAt}`
    : null;
}
