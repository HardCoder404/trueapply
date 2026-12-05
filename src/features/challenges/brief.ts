import { z } from "zod";

import type { ChallengeBrief } from "@/db/schema";

// The shape the challenge writer returns for the full task. Coding tasks
// carry at least one worked example; written ones may have none.
// Writers sometimes send an example's data as JSON rather than as text.
// Either way the candidate reads it as text, so lay it out as JSON.
const sample = z.preprocess(
  (value) => (typeof value === "string" ? value : JSON.stringify(value, null, 2)),
  z.string().min(1).max(2000),
);

export const challengeBriefSchema = z.object({
  context: z.string().min(40).max(1500),
  task: z.string().min(40).max(1500),
  requirements: z.array(z.string().min(5).max(400)).min(2).max(10),
  examples: z
    .array(
      z.object({
        input: sample,
        output: sample,
        explanation: z
          .string()
          .max(600)
          .nullish()
          .transform((value) => value || null),
      }),
    )
    .max(4),
  constraints: z.array(z.string().min(3).max(400)).max(8),
  deliverable: z.string().min(10).max(500),
}) satisfies z.ZodType<ChallengeBrief>;

// What every writer prompt asks for under "details".
export const briefInstructions = `"details" is the full task laid out the way a coding platform presents a problem, so a candidate can start without guessing:
  - "context": the situation in 2 to 4 sentences: the product, who uses the code, and what is wrong or missing today.
  - "task": exactly what to change or write, naming the functions, files, tables or output columns involved. Say what the result must contain, never the expression, join or code that produces it.
  - "requirements": 3 to 6 precise, testable statements of the behaviour expected after the change, including edge cases. Describe what must be true of the result, never how to get there: no hints at the technique, the fix or the query shape.
  - "examples": for coding tasks 2 or 3 worked examples with concrete "input" (a call, a request, rows, or a sequence of steps) and the exact "output" or result expected, plus a one-line "explanation" of why that output is right, or null. The input is only the data going in: for SQL, the CREATE TABLE and INSERT statements for the sample rows and nothing else; for code, the call or request. Never put the solution, or any part of it, in an example. If the result depends on the current time, start each SQL input with a line "-- Assume now() = 'YYYY-MM-DD HH:MM'". Lay table outputs out as plain aligned text. For written or design tasks, an empty array.
  - "constraints": assumptions and limits (what may be changed, data sizes, what is out of scope, which libraries are available). Can be empty.
  - "deliverable": one sentence on what to hand in.
"reference_solution": for SQL tasks, the complete query that solves the task, written against the tables in the examples. The candidate never sees it; it is run on the example data to work out each expected output. It returns exactly the columns the task names, in that order. For other languages null.`;

export const briefJsonShape = `"details":{"context":"","task":"","requirements":["",""],"examples":[{"input":"","output":"","explanation":null}],"constraints":[""],"deliverable":""},"reference_solution":null`;

// Lines that only a program has: an expected output made of these is the
// rewritten code itself, not what the code returns.
const definition =
  /^\s*(def |class |import |from \S+ import |(export )?(async )?function |export |(const|let) \w+ = (async )?\(|with \S)/;

// True when an example gives the answer away: for SQL, a query in the
// sample data instead of only the tables and rows; for code, an expected
// output that is a program rather than a result.
function leaks(example: { input: string; output: string }, language: string | null) {
  if (!language) return false;
  if (language === "sql")
    return /\bselect\b/i.test(example.input.replace(/insert\s+into[\s\S]*?;/gi, ""));
  return example.output.split("\n").filter((line) => definition.test(line)).length >= 2;
}

export const leaksAnswer = (brief: ChallengeBrief, language: string | null) =>
  brief.examples.some((example) => leaks(example, language));

// The brief with any example that gives the answer away left out.
export function safeBrief(
  brief: ChallengeBrief,
  language: string | null,
): ChallengeBrief {
  return {
    ...brief,
    examples: brief.examples.filter((example) => !leaks(example, language)),
  };
}

// The whole task as plain text, for the grader and the question writer.
export function briefText(challenge: {
  description: string;
  brief?: ChallengeBrief | null;
}) {
  const brief = challenge.brief;
  if (!brief) return challenge.description;
  const lines = [
    brief.context,
    `Task: ${brief.task}`,
    `Requirements:\n${brief.requirements.map((item) => `- ${item}`).join("\n")}`,
  ];
  if (brief.examples.length)
    lines.push(
      `Examples:\n${brief.examples
        .map(
          (example, index) =>
            `${index + 1}. Input: ${example.input}\n   Output: ${example.output}${example.explanation ? `\n   Why: ${example.explanation}` : ""}`,
        )
        .join("\n")}`,
    );
  if (brief.constraints.length)
    lines.push(
      `Constraints:\n${brief.constraints.map((item) => `- ${item}`).join("\n")}`,
    );
  lines.push(`Hand in: ${brief.deliverable}`);
  return lines.join("\n\n");
}
