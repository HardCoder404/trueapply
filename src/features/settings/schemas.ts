import { z } from "zod";

import { companySizes, experienceLevels, industries } from "@/lib/constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value.length ? value : null));

const name = z.string().trim().min(2, "Tell us your name").max(80);

export const seekerSettingsSchema = z.object({
  name,
  headline: optionalText(120),
  bio: optionalText(600),
  skills: z.array(z.string().trim().min(1).max(40)).max(20, "Keep it to 20 skills"),
  location: optionalText(80),
  experienceLevel: z.enum(experienceLevels, "Pick your experience level"),
  preferredRoles: z.array(z.string().trim().min(1).max(60)).max(5, "Keep it to 5 roles"),
  discoverable: z.boolean(),
  resumeUrl: z
    .union([
      z.literal(""),
      z
        .url({ protocol: /^https?$/, error: "Use a full link starting with https://" })
        .max(300, "Keep the link under 300 characters"),
    ])
    .transform((value) => value || null),
});

export const recruiterSettingsSchema = z.object({
  name,
  companyName: z.string().trim().min(2, "Company name is required").max(120),
  companySize: z.enum(companySizes, "Pick a company size"),
  industry: z.enum(industries, "Pick an industry"),
});
