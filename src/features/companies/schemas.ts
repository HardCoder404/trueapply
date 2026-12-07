import { z } from "zod";

import { optionalLink } from "@/features/settings/schemas";
import { companyKinds, companySizes, fundingStages, industries } from "@/lib/constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((value) => (value.length ? value : null));

const optionalChoice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.literal(""), z.enum(values)], { error: "Pick one of the options" })
    .transform((value) => value || null);

const tags = (max: number, each: number, what: string) =>
  z
    .array(
      z.string().trim().min(1).max(each, `Keep each ${what} under ${each} characters`),
    )
    .max(max, `Keep it to ${max} ${what}s`)
    .transform((list) => [...new Set(list)]);

// A value or a hiring round: a short title and a line about it.
const notes = (max: number, what: string) =>
  z
    .array(
      z.object({
        title: z.string().trim().min(2, `Give each ${what} a name`).max(60),
        detail: optionalText(200),
      }),
    )
    .max(max, `Keep it to ${max} ${what}s`);

export const maxValues = 4;
export const maxRounds = 6;

export const companyProfileSchema = z.object({
  name: z.string().trim().min(2, "Company name is required").max(120),
  tagline: optionalText(100),
  about: optionalText(1200),
  kind: z.enum(companyKinds, "Pick what kind of company it is"),
  size: z.enum(companySizes, "Pick a company size"),
  industry: z.enum(industries, "Pick an industry"),
  fundingStage: optionalChoice(fundingStages),
  foundedYear: z
    .string()
    .trim()
    .refine(
      (value) =>
        !value ||
        (/^\d{4}$/.test(value) && +value >= 1800 && +value <= new Date().getFullYear()),
      { error: "A year like 2019" },
    )
    .transform((value) => (value ? Number(value) : null)),
  headquarters: z.string().trim().min(2, "Where the company is based").max(80),
  offices: tags(8, 60, "office"),
  website: optionalLink(),
  linkedinUrl: optionalLink(["linkedin.com"]),
  xUrl: optionalLink(["x.com", "twitter.com"], "Use an x.com or twitter.com link"),
  benefits: tags(12, 40, "benefit"),
  techStack: tags(20, 30, "tool"),
  values: notes(maxValues, "value"),
  hiringProcess: notes(maxRounds, "round"),
});

export type CompanyProfileInput = z.infer<typeof companyProfileSchema>;

export const recruiterAccountSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  jobTitle: z.string().trim().min(2, "Say what you do there").max(80),
});
