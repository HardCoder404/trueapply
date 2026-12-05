import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { submissions, type Defense } from "@/db/schema";

import { generateDefenseQuestions } from "./defense";
import { writerUnavailable } from "./ensure";
import { evaluateSubmission } from "./evaluator";
import { settleSubmission } from "./settle";
import type { getChallenge } from "./queries";

export type LoadedChallenge = NonNullable<Awaited<ReturnType<typeof getChallenge>>>;

// The questions for the explain-your-code round, or null when the writer is
// unavailable.
export async function writeQuestions(challenge: LoadedChallenge, code: string) {
  try {
    return await generateDefenseQuestions({ challenge, code });
  } catch (error) {
    if (!writerUnavailable(error)) throw error;
    return null;
  }
}

export const asked = (questions: string[]) =>
  questions.map((question) => ({ question, answer: null, score: null, note: null }));

// Grades the code, then opens the explain-your-code round. With `deferred`
// the round opens without questions, because the candidate is not there to
// answer them: they fetch them when they come back and the clock starts then.
export async function gradeAndStore(
  submissionId: string,
  challenge: LoadedChallenge,
  answer: string,
  runOutput: string | null,
  deferred?: Defense["deferred"],
) {
  const db = getDb();
  try {
    const result = await evaluateSubmission({ challenge, answer, runOutput });
    await db
      .update(submissions)
      .set({
        codeScore: result.score,
        feedback: result.feedback,
        breakdown: result.breakdown,
      })
      .where(eq(submissions.id, submissionId));

    // Nothing to explain: no code of theirs, or a test that ended for leaving
    // and ranks at zero whatever is said about it. Either settles now.
    const row = await db.query.submissions.findFirst({
      columns: { userId: true, proctoring: true },
      where: eq(submissions.id, submissionId),
    });
    if (row && (result.untouched || row.proctoring?.endedForLeaving)) {
      await settleSubmission({
        submissionId,
        userId: row.userId,
        challenge,
        codeScore: result.score,
        defense: null,
      });
      return true;
    }

    // If the question writer is down the round still opens, without
    // questions, and the candidate fetches them when the writer is back.
    // Skipping the round instead would let a busy model wave everyone through.
    const questions = deferred ? [] : await writeQuestions(challenge, answer);
    const defense: Defense = {
      questions: asked(questions ?? []),
      askedAt: new Date().toISOString(),
      answeredAt: null,
      integrity: null,
      score: null,
      summary: null,
      ...(deferred && { deferred }),
    };
    await db
      .update(submissions)
      .set({ status: "defending", defense })
      .where(eq(submissions.id, submissionId));
    return true;
  } catch (error) {
    if (!writerUnavailable(error)) throw error;
    await db
      .update(submissions)
      .set({ status: "failed" })
      .where(eq(submissions.id, submissionId));
    return false;
  }
}
