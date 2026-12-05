import { z } from "zod";

import {
  companySizes,
  experienceLevels,
  industries,
  noticePeriods,
  workModes,
} from "@/lib/constants";
import { maxExtraLinks } from "./links";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length ? value : null));

// The site a link points at; the link check itself reports a malformed one.
function hostOf(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

// An optional https link, kept to one site when hosts are given.
const optionalLink = (hosts: string[] = [], error = `Use a ${hosts[0]} link`) =>
  z
    .union([
      z.literal(""),
      z
        .url({ protocol: /^https?$/, error: "Use a full link starting with https://" })
        .max(300, "Keep the link under 300 characters")
        .refine(
          (value) => {
            const host = hostOf(value);
            return !hosts.length || host === null || hosts.includes(host);
          },
          { error },
        ),
    ])
    .transform((value) => value || null);

// A choice that may also be left unmade.
const optionalChoice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.literal(""), z.enum(values)], { error: "Pick one of the options" })
    .transform((value) => value || null);

const name = z.string().trim().min(2, "Tell us your name").max(80);

// Digits with an optional country code; spaces, dashes and brackets between
// them are fine and are kept the way they were typed.
const phone = z
  .string()
  .trim()
  .max(24)
  .refine((value) => !value || /^\+?\d{8,15}$/.test(value.replace(/[\s().-]/g, "")), {
    error: "Use 8 to 15 digits, with the country code if you like",
  })
  .transform((value) => value.replace(/\s+/g, " ") || null);

// Cost to company, typed in lakhs a year (8 or 8.5) and kept in rupees.
const lakhsAYear = z
  .string()
  .trim()
  .refine(
    (value) =>
      !value || (/^\d{1,3}(\.\d{1,2})?$/.test(value) && +value >= 0.1 && +value <= 500),
    { error: "Lakhs a year, like 8 or 8.5, up to 500" },
  )
  .transform((value) => (value ? Math.round(Number(value) * 100_000) : null));

export const seekerProfileSchema = z
  .object({
    name,
    headline: optionalText(120),
    currentPosition: optionalText(100),
    bio: optionalText(600),
    skills: z.array(z.string().trim().min(1).max(40)).max(20, "Keep it to 20 skills"),
    location: optionalText(80),
    experienceLevel: z.enum(experienceLevels, "Pick your experience level"),
    noticePeriod: optionalChoice(noticePeriods),
    workMode: optionalChoice(workModes),
    preferredRoles: z
      .array(z.string().trim().min(1).max(60))
      .max(5, "Keep it to 5 roles"),
    websiteUrl: optionalLink(),
    githubUrl: optionalLink(["github.com"]),
    linkedinUrl: optionalLink(["linkedin.com"]),
    xUrl: optionalLink(["x.com", "twitter.com"], "Use an x.com or twitter.com link"),
    links: z
      .array(
        z.object({
          label: z
            .string()
            .trim()
            .min(1, "Give each link a name")
            .max(30, "Keep link names under 30 characters"),
          url: z
            .url({ protocol: /^https?$/, error: "Use full links starting with https://" })
            .max(300, "Keep each link under 300 characters"),
        }),
      )
      .max(maxExtraLinks, `Keep it to ${maxExtraLinks} more links`),
    resumeUrl: optionalLink(),
    phone,
    whatsapp: z.boolean(),
    shareEmail: z.boolean(),
    currentCtc: lakhsAYear,
    expectedCtc: lakhsAYear,
  })
  .refine((profile) => !profile.whatsapp || profile.phone, {
    path: ["whatsapp"],
    error: "Add the phone number first",
  })
  // A WhatsApp link needs the full international number.
  .refine(
    (profile) => !profile.whatsapp || !profile.phone || profile.phone.startsWith("+"),
    {
      path: ["whatsapp"],
      error: "Start the number with its country code, like +91, so WhatsApp finds it",
    },
  );

export const recruiterSettingsSchema = z.object({
  name,
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  companySize: z.enum(companySizes, "Pick a company size"),
  industry: z.enum(industries, "Pick an industry"),
  about: optionalText(600),
  website: optionalLink(),
  headquarters: optionalText(80),
  foundedYear: z
    .string()
    .trim()
    .refine((value) => !value || (/^\d{4}$/.test(value) && +value >= 1800), {
      error: "A year like 2019",
    })
    .transform((value) => (value ? Number(value) : null)),
});
