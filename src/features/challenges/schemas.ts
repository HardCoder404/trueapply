import { z } from "zod";

import { challengeDifficulties, challengeTypes } from "@/lib/constants";

import { challengeBriefSchema } from "./brief";

export const challengeLanguages = ["javascript", "typescript", "python", "sql"] as const;
export type ChallengeLanguage = (typeof challengeLanguages)[number];

export const challengeLanguageLabels: Record<ChallengeLanguage, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  sql: "SQL",
};

export const generatedChallenges = z.object({
  challenges: z
    .array(
      z.object({
        title: z.string().min(4).max(100),
        skill: z.string().min(1).max(40),
        type: z.enum(challengeTypes),
        difficulty: z.enum(challengeDifficulties),
        time_limit_minutes: z.number().int().min(10).max(60),
        language: z.enum(challengeLanguages).nullable(),
        brief: z.string().min(40).max(600),
        details: challengeBriefSchema,
        reference_solution: z.string().max(6000).nullish(),
        starter_code: z.string().max(4000).nullable(),
        rubric: z.array(z.string().min(3).max(200)).min(2).max(6),
      }),
    )
    .min(2)
    .max(3),
});

const generatedTask = {
  title: z.string().min(4).max(100),
  skill: z.string().min(1).max(40),
  type: z.enum(challengeTypes),
  difficulty: z.enum(challengeDifficulties),
  language: z.enum(challengeLanguages),
  brief: z.string().min(40).max(600),
  details: challengeBriefSchema,
  reference_solution: z.string().max(6000).nullish(),
  starter_code: z.string().min(40).max(5000),
  rubric: z.array(z.string().min(3).max(200)).min(2).max(6),
};

// One task for the AI-allowed track: an assistant's draft with planted
// defects, plus the grader's key to them.
export const generatedAiReview = z.object({
  ...generatedTask,
  time_limit_minutes: z.number().int().min(15).max(45),
  planted_defects: z.array(z.string().min(8).max(400)).min(2).max(4),
});

// One short task for a finalist's live round. The time limit is fixed.
export const generatedLive = z.object(generatedTask);

export const evaluation = z.object({
  correctness: z.number().int().min(0).max(40),
  quality: z.number().int().min(0).max(25),
  edge_cases: z.number().int().min(0).max(20),
  readability: z.number().int().min(0).max(15),
  feedback: z.string().min(20).max(900),
  strengths: z.array(z.string().max(160)).max(4),
  gaps: z.array(z.string().max(160)).max(4),
});

export const integritySchema = z.object({
  pasteAttempts: z.number().int().min(0).max(10_000),
  tabSwitches: z.number().int().min(0).max(10_000),
  activeSeconds: z.number().int().min(0).max(100_000),
});

export const maxAnswerLength = 20_000;

export const submissionSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(20, "That is too short to grade. Write out your solution.")
    .max(maxAnswerLength, "Keep it under 20,000 characters"),
  runOutput: z.string().max(4000).optional(),
});

export const defenseQuestions = z.object({
  questions: z.array(z.string().trim().min(15).max(240)).length(3),
});

export const defenseGrading = z.object({
  answers: z
    .array(
      z.object({
        score: z.number().int().min(0).max(100),
        note: z.string().max(240),
      }),
    )
    .min(1)
    .max(3),
  overall: z.number().int().min(0).max(100),
  summary: z.string().min(10).max(320),
});

export const defenseAnswerSchema = z.string().trim().max(1500);

export const snapshotSchema = z.object({
  challengeId: z.uuid(),
  code: z.string().max(20000),
  // Sent as the candidate leaves the editor, so the last edits are kept.
  leaving: z.boolean().optional(),
});
