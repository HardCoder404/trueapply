import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { submissions } from "@/db/schema";

import { gradeAndStore, type LoadedChallenge } from "./grading";
import { getChallenge, lastSnapshot } from "./queries";

// A submit that set off at 0:00 still counts if it lands within this.
export const graceMs = 60_000;

export function attemptDeadline(
  submission: { startedAt: Date },
  challenge: { timeLimitMinutes: number },
) {
  return submission.startedAt.getTime() + challenge.timeLimitMinutes * 60_000;
}

// Past the clock and the grace after it: nothing sent now can count.
export function attemptOverdue(
  submission: { startedAt: Date },
  challenge: { timeLimitMinutes: number },
) {
  return Date.now() > attemptDeadline(submission, challenge) + graceMs;
}

// Whole minutes left on a started attempt, never below zero.
export function minutesLeft(
  submission: { startedAt: Date },
  challenge: { timeLimitMinutes: number },
) {
  return Math.max(
    0,
    Math.ceil((attemptDeadline(submission, challenge) - Date.now()) / 60_000),
  );
}

// Ends an attempt whose clock ran out. The clock is wall time from Start, so
// leaving the page does not pause it; nothing is lost either way. The code
// graded is what the editor sent at 0:00, or else the last autosave. With no
// work at all the attempt scores zero, which still counts as taken.
export async function closeAttempt(
  submission: { id: string; startedAt: Date; status: string },
  challenge: LoadedChallenge,
  sent: string | null,
) {
  if (submission.status !== "started") return;
  const db = getDb();
  // Sent early at 0:00 by the page, the time is now; closed late, the deadline.
  const deadline = new Date(Math.min(Date.now(), attemptDeadline(submission, challenge)));

  const saved = sent?.trim() ? sent : ((await lastSnapshot(submission.id))?.code ?? "");
  const worked =
    saved.trim().length > 0 && saved.trim() !== (challenge.starterCode ?? "").trim();

  // Claim the attempt first so two closers (the page and the cron) cannot
  // both grade it.
  const [claimed] = await db
    .update(submissions)
    .set(
      worked
        ? { status: "submitted", code: saved, submittedAt: deadline }
        : {
            status: "evaluated",
            code: saved || null,
            submittedAt: deadline,
            codeScore: 0,
            score: 0,
            feedback:
              "Time ran out before any change was saved, so there was nothing to grade.",
          },
    )
    .where(and(eq(submissions.id, submission.id), eq(submissions.status, "started")))
    .returning({ id: submissions.id });
  if (!claimed || !worked) return;

  await gradeAndStore(submission.id, challenge, saved, null, "time_up");
}

// Attempts whose clock ran out while nobody was on the page. Called by the
// expiry cron; the challenge page closes its own on the next visit.
// Grading is a model call each, so the cron stops starting new ones once its
// time budget is spent and leaves the rest for the next run.
export async function closeExpiredAttempts(now = Date.now(), budgetMs = 200_000) {
  const rows = await getDb().query.submissions.findMany({
    where: (submission, { eq: equals }) => equals(submission.status, "started"),
    columns: { id: true, startedAt: true, status: true, challengeId: true },
    limit: 200,
  });

  let closed = 0;
  for (const row of rows) {
    if (Date.now() - now > budgetMs) break;
    const challenge = await getChallenge(row.challengeId);
    if (!challenge || now <= attemptDeadline(row, challenge) + graceMs) continue;
    await closeAttempt(row, challenge, null);
    closed += 1;
  }
  return closed;
}
