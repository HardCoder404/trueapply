// Lays out older challenges the way new ones are written: context, task,
// requirements, worked examples, constraints and what to hand in. The task
// itself, its starter code and rubric stay exactly as they are, so attempts
// already made remain valid. Briefs a company wrote by hand are left alone.
//
//   npx tsx --conditions=react-server --env-file=.env scripts/backfill-briefs.mts [--all]
//
// --all lays out every generated task again, not just those without one.
// --only="Title" (repeatable) limits the run to those tasks.
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { challenges } from "@/db/schema";
import {
  briefInstructions,
  briefJsonShape,
  challengeBriefSchema,
  leaksAnswer,
} from "@/features/challenges/brief";
import { settleBrief } from "@/features/challenges/sql-examples";
import { completeJson } from "@/lib/ai/groq";

const prompt = `You rewrite an existing work-sample task for a hiring platform into a fuller layout. Do not change what is asked: same goal, same code, same scope, same rubric. Explain it better, the way a coding platform presents a problem, and add worked examples that match the given code exactly (names, signatures, data shapes). Where the task as written gives away how to solve it (a join type, a function, an expression), leave that out: say what the result must contain, not how to get it.

${briefInstructions}

Respond with JSON only: {${briefJsonShape}}`;

const db = getDb();
const all = process.argv.includes("--all");
const rows = await db.query.challenges.findMany({
  where: all
    ? eq(challenges.custom, false)
    : and(isNull(challenges.brief), eq(challenges.custom, false)),
});

const only = process.argv
  .filter((arg) => arg.startsWith("--only="))
  .map((arg) => arg.slice("--only=".length));
const picked = only.length ? rows.filter((row) => only.includes(row.title)) : rows;

let done = 0;
for (const row of picked) {
  // The free tier is busy now and then: wait and try again a couple of times.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const { details, reference_solution } = await completeJson({
        system: prompt,
        user: [
          `Title: ${row.title}`,
          `Skill: ${row.skill}${row.language ? `, language: ${row.language}` : ""}`,
          `Task as written:\n${row.description}`,
          `Rubric:\n${row.rubric.map((item) => `- ${item}`).join("\n")}`,
          row.starterCode ? `Starter code:\n${row.starterCode}` : "Starter code: none",
          ...(row.language === "sql"
            ? [
                "This is a SQL task, so reference_solution is required: the full query that solves it, runnable on Postgres against the tables your examples create.",
              ]
            : []),
        ].join("\n\n"),
        schema: z.object({
          details: challengeBriefSchema,
          reference_solution: z.string().max(6000).nullish(),
        }),
        maxTokens: 3000,
        timeoutMs: 60_000,
      });
      if (row.language === "sql" && !reference_solution?.trim())
        throw new Error("no reference query came back");
      if (leaksAnswer(details, row.language))
        throw new Error("an example gave the answer away");
      await db
        .update(challenges)
        .set({
          brief: await settleBrief(details, row.language, reference_solution, (reason) =>
            console.log(`     dropped an example of ${row.title}: ${reason}`),
          ),
        })
        .where(eq(challenges.id, row.id));
      done += 1;
      console.log(`ok   ${row.title}`);
      break;
    } catch (error) {
      console.log(`try ${attempt} ${row.title}: ${(error as Error).message}`);
      await new Promise((resolve) => setTimeout(resolve, 15_000));
    }
  }
}
console.log(`${done} of ${picked.length} laid out`);
