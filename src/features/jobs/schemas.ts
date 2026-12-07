import { z } from "zod";

import { companySizes, employmentTypes, workplaceTypes } from "@/lib/constants";
import { daysBetween } from "@/lib/format";

const lakhs = z.coerce
  .number({ message: "Enter a number in lakhs" })
  .positive("Must be above zero")
  .max(1000, "That is more than ₹10 crore, check the number");

export const jobSchema = z
  .object({
    title: z.string().trim().min(4, "Title is too short").max(100),
    description: z
      .string()
      .trim()
      .min(120, "Candidates need at least a paragraph. Aim for 120+ characters.")
      .max(8000, "Keep it under 8000 characters"),
    salaryMinLakhs: lakhs,
    salaryMaxLakhs: lakhs,
    location: z.string().trim().min(2, "Add a city or region").max(80),
    workplace: z.enum(workplaceTypes, "Pick where the work happens"),
    employmentType: z.enum(employmentTypes, "Pick the kind of role"),
    department: z
      .string()
      .trim()
      .max(60)
      .transform((value) => value || null),
    experienceMin: z.coerce
      .number({ message: "Years, like 2" })
      .int("Whole years")
      .min(0)
      .max(30, "Up to 30 years"),
    experienceMax: z
      .string()
      .trim()
      .refine((value) => !value || (/^\d{1,2}$/.test(value) && +value <= 40), {
        message: "Years, like 5, or leave it empty",
      })
      .transform((value) => (value ? Number(value) : null)),
    openings: z.coerce
      .number({ message: "How many people, like 1" })
      .int()
      .min(1, "At least one")
      .max(100, "Up to 100"),
    skills: z
      .array(z.string().trim().min(1).max(40))
      .min(1, "Add at least one skill")
      .max(15, "Keep it to 15 skills"),
    deadline: z.coerce
      .date({ message: "Pick a deadline" })
      .refine(
        (date) => daysBetween(new Date(), date) >= 1,
        "Deadline must be at least a day away",
      )
      .refine(
        (date) => daysBetween(new Date(), date) <= 180,
        "Deadlines beyond six months look like evergreen postings",
      ),
  })
  .refine((job) => job.salaryMaxLakhs >= job.salaryMinLakhs, {
    path: ["salaryMaxLakhs"],
    message: "Maximum must be at least the minimum",
  })
  .refine((job) => job.experienceMax == null || job.experienceMax >= job.experienceMin, {
    path: ["experienceMax"],
    message: "Must be at least the minimum",
  });

export type JobInput = z.infer<typeof jobSchema>;

// Each field falls back to unset on its own, so one bad value in the address
// drops only that filter instead of the whole search.
const optional = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

export const postedWithin = ["1", "7", "30"] as const;
export const jobSorts = ["new", "salary", "closing"] as const;

export const jobFiltersSchema = z.object({
  q: optional(z.string().trim().max(80)),
  location: optional(z.string().trim().max(80)),
  remote: optional(z.literal("1")),
  min: optional(z.coerce.number().min(0).max(1000)),
  skill: optional(z.string().trim().max(40)),
  score: optional(z.enum(["likely", "verified"])),
  posted: optional(z.enum(postedWithin)),
  size: optional(z.enum(companySizes)),
  verified: optional(z.literal("1")),
  sort: optional(z.enum(jobSorts)),
  page: optional(z.coerce.number().int().min(1)),
});

export type JobFilters = z.infer<typeof jobFiltersSchema>;
