import { completeJson } from "@/lib/ai/groq";

import { generatedChallenges } from "./schemas";

const generatorPrompt = `You design short, role-specific work samples for a hiring platform. Not LeetCode puzzles: tasks that resemble the first week on the job.

Produce 2 or 3 challenges for the role below. Rules:
- Each challenge targets ONE skill from the job's skill list, and the "skill" field must match that list exactly.
- Choose "type" from frontend, backend, data, design, general based on the task.
- Completable within time_limit_minutes (10 to 60) by a competent candidate with no setup.
- "language": "javascript" only for tasks that run as a plain script with console output (no imports, no DOM, no frameworks). Use "typescript" for React, TSX or typed code, "python" when the skill demands it, "sql" for query or schema tasks, and null for written or design tasks.
- "brief" is the full task in plain text: context, what to build or write, inputs and expected outputs, and what to hand in. No markdown headings.
- For coding tasks (language not null) "starter_code" is REQUIRED: realistic existing code in that language that already works for the common case. That is a module of 20 to 60 lines, or for sql the table definitions as comments followed by an existing query of 10 to 40 lines. The brief then asks the candidate to fix one specific bug in it or extend it with one concrete capability, and says so explicitly. Never ask for a solution from a blank file: an edit inside given code under a time limit shows understanding, a from-scratch answer can come from anywhere. For written or design tasks starter_code is null.
- "rubric" lists 3 to 5 concrete, checkable criteria a grader will use. For coding tasks the first criterion is that the candidate worked within the given code (kept its structure and names, changed what the brief asked) instead of rewriting it.

Respond with JSON only:
{"challenges":[{"title":"","skill":"","type":"","difficulty":"easy|medium|hard","time_limit_minutes":30,"language":"javascript|typescript|python|sql|null","brief":"","starter_code":null,"rubric":["",""]}]}`;

type JobForGeneration = {
  title: string;
  description: string;
  skills: string[];
};

export async function generateChallenges(job: JobForGeneration) {
  const result = await completeJson({
    system: generatorPrompt,
    user: `Role: ${job.title}\nSkills: ${job.skills.join(", ")}\n\nJob description:\n${job.description.slice(0, 5000)}`,
    schema: generatedChallenges,
    maxTokens: 4000,
  });

  return result.challenges.map((challenge, position) => ({
    title: challenge.title,
    description: challenge.brief,
    skill:
      job.skills.find((s) => s.toLowerCase() === challenge.skill.toLowerCase()) ??
      challenge.skill,
    type: challenge.type,
    difficulty: challenge.difficulty,
    timeLimitMinutes: challenge.time_limit_minutes,
    language: challenge.language,
    starterCode: challenge.starter_code,
    rubric: challenge.rubric,
    position,
  }));
}
