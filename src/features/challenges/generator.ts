import { completeJson, GroqUnavailableError } from "@/lib/ai/groq";
import { liveRoundMinutes } from "@/lib/constants";

import { briefInstructions, briefJsonShape } from "./brief";
import { settleBrief } from "./sql-examples";
import { generatedAiReview, generatedChallenges, generatedLive } from "./schemas";

const generatorPrompt = `You design short, role-specific work samples for a hiring platform. Not LeetCode puzzles: tasks that resemble the first week on the job.

Produce 2 or 3 challenges for the role below. Rules:
- Each challenge targets ONE skill from the job's skill list, and the "skill" field must match that list exactly.
- Choose "type" from frontend, backend, data, design, general based on the task.
- Completable within time_limit_minutes (10 to 60) by a competent candidate with no setup.
- "language": "javascript" only for tasks that run as a plain script with console output (no imports, no DOM, no frameworks). Use "typescript" for React, TSX or typed code, "python" when the skill demands it, "sql" for query or schema tasks, and null for written or design tasks.
- "brief" is a one or two sentence summary of the task for lists, under 300 characters.
- ${briefInstructions}
- For coding tasks (language not null) "starter_code" is REQUIRED: realistic existing code in that language that already works for the common case. That is a module of 20 to 60 lines, or for sql the table definitions as comments followed by an existing query of 10 to 40 lines. The brief then asks the candidate to fix one specific bug in it or extend it with one concrete capability, and says so explicitly. Never ask for a solution from a blank file: an edit inside given code under a time limit shows understanding, a from-scratch answer can come from anywhere. For written or design tasks starter_code is null.
- "rubric" lists 3 to 5 concrete, checkable criteria a grader will use. For coding tasks the first criterion is that the candidate worked within the given code (kept its structure and names, changed what the brief asked) instead of rewriting it.

Respond with JSON only:
{"challenges":[{"title":"","skill":"","type":"","difficulty":"easy|medium|hard","time_limit_minutes":30,"language":"javascript|typescript|python|sql|null","brief":"",${briefJsonShape},"starter_code":null,"rubric":["",""]}]}`;

const aiReviewPrompt = `You design one work sample for a hiring platform's AI-allowed track. Candidates may use any AI tool on it, so producing code proves nothing. The task tests judgment: reviewing a draft that an AI assistant wrote.

Produce ONE challenge for the role below. Rules:
- It targets ONE skill from the job's skill list, and the "skill" field must match that list exactly.
- "language" is one of javascript, typescript, python, sql. Use "javascript" only for code that runs as a plain script.
- "starter_code" is the AI-written draft: 30 to 70 lines that look plausible and mostly work, with exactly three planted defects of different kinds (for example a logic bug on a boundary, an unhandled failure, a security or data-integrity problem, a performance trap). Never mark the defects with comments or names that give them away.
- "brief" is a one or two sentence summary for lists, under 300 characters.
- ${briefInstructions}
  For this task the context says an AI assistant wrote the draft and what it was meant to do; the task asks the candidate to list each defect and why it matters in production as comments at the top of the file, and to hand in the corrected code; it says AI tools are allowed. Requirements and examples describe the intended behaviour of the code, and must not reveal the defects or how many there are.
- "planted_defects" is the grader's key: an array of exactly three strings, one per planted defect, each naming where it is and why it is wrong. The candidate never sees it.
- "rubric" is a separate array of exactly 4 short criteria the candidate does see, so it must not name or hint at the defects: each real defect is identified with its impact, the fixes are correct and minimal, nothing harmless is reported as a defect, the corrected code still does its job.
- "time_limit_minutes" between 20 and 40.

Respond with JSON only:
{"title":"","skill":"","type":"frontend|backend|data|design|general","difficulty":"easy|medium|hard","time_limit_minutes":30,"language":"javascript|typescript|python|sql","brief":"",${briefJsonShape},"starter_code":"","planted_defects":["","",""],"rubric":["","","",""]}`;

const livePrompt = `You design one short live-round task for a hiring platform. A company asked a finalist to take it in one sitting, usually while they are on a call together. It has to be answerable in ${liveRoundMinutes} minutes and must be new to the candidate.

Produce ONE challenge for the role below. Rules:
- It targets ONE skill from the job's skill list, and the "skill" field must match that list exactly.
- "language" is one of javascript, typescript, python, sql. Use "javascript" only for code that runs as a plain script.
- "starter_code" is REQUIRED: 15 to 40 lines of realistic code that works for the common case. The brief asks for one specific fix or one small extension inside it, and says so explicitly.
- "brief" is a one or two sentence summary for lists, under 300 characters.
- ${briefInstructions}
- "rubric" lists 3 concrete, checkable criteria. The first is that the candidate worked within the given code.
- "difficulty" is easy or medium. Nothing that needs setup or reading long documentation.
- Do not repeat or lightly rephrase any task the candidate has already seen (listed below).

Respond with JSON only:
{"title":"","skill":"","type":"frontend|backend|data|design|general","difficulty":"easy|medium","language":"javascript|typescript|python|sql","brief":"",${briefJsonShape},"starter_code":"","rubric":["",""]}`;

type JobForGeneration = {
  title: string;
  description: string;
  skills: string[];
};

function describeJob(job: JobForGeneration) {
  return `Role: ${job.title}\nSkills: ${job.skills.join(", ")}\n\nJob description:\n${job.description.slice(0, 5000)}`;
}

// The model sometimes changes the casing of a skill; keep the job's spelling.
function jobSkill(job: JobForGeneration, skill: string) {
  return job.skills.find((s) => s.toLowerCase() === skill.toLowerCase()) ?? skill;
}

// A single task has no spare to fall back on, and the model now and then
// returns one that does not fit the shape. One more try is cheaper than an
// error.
async function twice<T>(write: () => Promise<T>) {
  try {
    return await write();
  } catch (error) {
    if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
      throw error;
    return write();
  }
}

export async function generateAiReviewChallenge(job: JobForGeneration) {
  const task = await twice(() =>
    completeJson({
      system: aiReviewPrompt,
      user: describeJob(job),
      schema: generatedAiReview,
      maxTokens: 5000,
      timeoutMs: 60_000,
    }),
  );

  return {
    title: task.title,
    description: task.brief,
    brief: await settleBrief(task.details, task.language, task.reference_solution),
    skill: jobSkill(job, task.skill),
    type: task.type,
    difficulty: task.difficulty,
    timeLimitMinutes: task.time_limit_minutes,
    language: task.language,
    starterCode: task.starter_code,
    rubric: task.rubric,
    mode: "ai_allowed" as const,
    answerKey: task.planted_defects.join("\n"),
  };
}

export async function generateLiveChallenge(job: JobForGeneration, seenTitles: string[]) {
  const seen = seenTitles.length
    ? seenTitles.map((title) => `- ${title}`).join("\n")
    : "- none";
  const task = await twice(() =>
    completeJson({
      system: livePrompt,
      user: `${describeJob(job)}\n\nTasks the candidate has already seen:\n${seen}`,
      schema: generatedLive,
      maxTokens: 4000,
      timeoutMs: 60_000,
    }),
  );

  return {
    title: task.title,
    description: task.brief,
    brief: await settleBrief(task.details, task.language, task.reference_solution),
    skill: jobSkill(job, task.skill),
    type: task.type,
    difficulty: task.difficulty,
    timeLimitMinutes: liveRoundMinutes,
    language: task.language,
    starterCode: task.starter_code,
    rubric: task.rubric,
  };
}

export async function generateChallenges(job: JobForGeneration) {
  const result = await completeJson({
    system: generatorPrompt,
    user: describeJob(job),
    schema: generatedChallenges,
    maxTokens: 9000,
    timeoutMs: 90_000,
  });

  return Promise.all(
    result.challenges.map(async (challenge, position) => ({
      title: challenge.title,
      description: challenge.brief,
      brief: await settleBrief(
        challenge.details,
        challenge.language,
        challenge.reference_solution,
      ),
      skill: jobSkill(job, challenge.skill),
      type: challenge.type,
      difficulty: challenge.difficulty,
      timeLimitMinutes: challenge.time_limit_minutes,
      language: challenge.language,
      starterCode: challenge.starter_code,
      rubric: challenge.rubric,
      position,
    })),
  );
}
