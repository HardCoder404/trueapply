import { z } from "zod";

import { companyProfileSchema } from "@/features/companies/schemas";
import { optionalChoice, optionalLink } from "@/features/settings/schemas";
import {
  companyKinds,
  companySizes,
  experienceLevels,
  industries,
  noticePeriods,
  workModes,
} from "@/lib/constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length ? value : null));

const name = z.string().trim().min(2, "Tell us your name").max(80);

const domain = z
  .string()
  .trim()
  .toLowerCase()
  .transform(
    (value) =>
      value
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .split("/")[0],
  )
  .pipe(z.string().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Enter a domain like acme.com"));

export const seekerOnboardingSchema = z.object({
  role: z.literal("seeker"),
  name,
  headline: optionalText(120),
  bio: optionalText(600),
  skills: z.array(z.string().trim().min(1).max(40)).max(20, "Keep it to 20 skills"),
  location: optionalText(80),
  experienceLevel: z.enum(experienceLevels, "Pick your experience level"),
  currentPosition: optionalText(100),
  workMode: optionalChoice(workModes),
  noticePeriod: optionalChoice(noticePeriods),
});

export const recruiterOnboardingSchema = z.object({
  role: z.literal("recruiter"),
  name,
  jobTitle: z.string().trim().min(2, "Say what you do there").max(80),
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  companyDomain: domain,
  headquarters: z.string().trim().min(2, "Where the company is based").max(80),
  kind: z.enum(companyKinds, "Pick what kind of company it is"),
  companySize: z.enum(companySizes, "Pick a company size"),
  industry: z.enum(industries, "Pick an industry"),
  linkedinUrl: optionalLink(["linkedin.com"]),
  tagline: companyProfileSchema.shape.tagline,
});

// A recruiter joining a company that is already here only says who they are.
export const recruiterJoinSchema = recruiterOnboardingSchema.pick({
  role: true,
  name: true,
  jobTitle: true,
  companyDomain: true,
});

export const onboardingSchema = z.discriminatedUnion("role", [
  seekerOnboardingSchema,
  recruiterOnboardingSchema,
]);

export type OnboardingInput = z.infer<typeof onboardingSchema>;
