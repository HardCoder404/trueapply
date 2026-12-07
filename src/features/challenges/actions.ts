"use server";

import { auth } from "@clerk/nextjs/server";
import { and, asc, count, eq, isNull, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import {
  challenges,
  proctorFrames,
  submissionSnapshots,
  submissions,
  type Defense,
  type Proctoring,
} from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { GroqUnavailableError } from "@/lib/ai/groq";

import { writerUnavailable } from "./ensure";
import { generateAiReviewChallenge, generateChallenges } from "./generator";
import {
  countJobSubmissions,
  getChallenge,
  getSubmission,
  getSubmissionForCompany,
  lastSnapshot,
  listJobChallenges,
  listSnapshots,
} from "./queries";
import {
  defenseAnswerSchema,
  integritySchema,
  snapshotSchema,
  submissionSchema,
  maxAnswerLength,
} from "./schemas";
import { defenseExpired } from "./authorship";
import { attemptDeadline, closeAttempt, graceMs } from "./expiry";
import { proctorStrikeLimit, proctored } from "./proctoring";
import { asked, gradeAndStore, writeQuestions } from "./grading";
import { gradeDefenseAndSettle } from "./settle";
import { limitMessage, takeAllowance } from "@/lib/usage";

export type SubmissionState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
} | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseIntegrity(raw: string) {
  try {
    const parsed = integritySchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function seekerAccount() {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  return account?.role === "seeker" ? account : null;
}

// What regenerating replaces: the generated set. Briefs the company wrote and
// live rounds already sent to a candidate stay.
function generatedForJob(jobId: string) {
  return and(
    eq(challenges.jobId, jobId),
    eq(challenges.custom, false),
    isNull(challenges.liveForUserId),
  );
}

export async function regenerateChallenges(formData: FormData) {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const company = account?.role === "recruiter" ? account.company : null;
  const job = company ? await getCompanyJob(text(formData, "jobId"), company.id) : null;
  if (!job || job.status === "archived") return;
  if (!(await takeAllowance(account!.id, "writer")))
    redirect(`/recruiter/jobs/${job.id}?notice=limit`);

  // Write the new set first: if the writer is down, the old set stays and
  // the role keeps something to apply with.
  let generated: Awaited<ReturnType<typeof generateChallenges>>;
  try {
    generated = await generateChallenges(job);
  } catch (error) {
    if (!writerUnavailable(error)) throw error;
    redirect(`/recruiter/jobs/${job.id}?notice=regenerate-failed`);
  }
  if (!generated.length) redirect(`/recruiter/jobs/${job.id}?notice=regenerate-failed`);

  const db = getDb();
  const insert = db
    .insert(challenges)
    .values(generated.map((challenge) => ({ ...challenge, jobId: job.id })));
  if ((await countJobSubmissions(job.id)) > 0) {
    await db.batch([
      db.update(challenges).set({ active: false }).where(generatedForJob(job.id)),
      insert,
    ]);
  } else {
    await db.batch([db.delete(challenges).where(generatedForJob(job.id)), insert]);
  }

  revalidatePath(`/recruiter/jobs/${job.id}`);
  revalidatePath(`/jobs/${job.slug}/challenges`);
  redirect(`/recruiter/jobs/${job.id}`);
}

// Adds one task from the AI-allowed track to a role: a draft an assistant
// wrote, with planted defects for the candidate to find.
export async function addAiChallenge(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const company = account?.role === "recruiter" ? account.company : null;
  const job = company ? await getCompanyJob(text(formData, "jobId"), company.id) : null;
  if (!job || job.status === "archived")
    return { message: "This role cannot take new challenges." };

  const existing = await listJobChallenges(job.id);
  if (!existing.some((challenge) => challenge.mode === "ai_allowed")) {
    if (!(await takeAllowance(account!.id, "writer")))
      return { message: limitMessage("writer") };
    let task: Awaited<ReturnType<typeof generateAiReviewChallenge>>;
    try {
      task = await generateAiReviewChallenge(job);
    } catch (error) {
      if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
        throw error;
      return { message: "The task writer is busy. Try again in a moment." };
    }
    await getDb()
      .insert(challenges)
      .values({ ...task, jobId: job.id, position: existing.length });
  }

  revalidatePath(`/recruiter/jobs/${job.id}`);
  revalidatePath(`/jobs/${job.slug}/challenges`);
  redirect(`/recruiter/jobs/${job.id}`);
}

export async function startChallenge(formData: FormData) {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge || !challenge.active) return;

  // A live round belongs to one candidate, and stays open to them after the
  // role stops taking new applicants.
  const live = challenge.liveForUserId !== null;
  if (live && challenge.liveForUserId !== account.id) return;
  if (live ? challenge.job.status === "archived" : challenge.job.status !== "open")
    return;

  const existing = await getSubmission(challenge.id, account.id);
  // A new attempt starts only once the rules were read and agreed to.
  if (!existing && text(formData, "agreed") !== "1") return;
  if (!existing) {
    await getDb()
      .insert(submissions)
      .values({ challengeId: challenge.id, userId: account.id });
  }

  redirect(`/challenges/${challenge.id}`);
}

export async function submitChallenge(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge) return { message: "Sign in as a job seeker to submit." };

  const submission = await getSubmission(challenge.id, account.id);
  if (!submission || submission.status !== "started") {
    return { message: "This challenge has already been submitted." };
  }

  // The clock ran out: whatever the editor holds now (the page sends it at
  // 0:00) or, failing that, the last autosave is what gets graded.
  if (Date.now() > attemptDeadline(submission, challenge) || text(formData, "timeUp")) {
    const late = Date.now() > attemptDeadline(submission, challenge) + graceMs;
    if (!late) {
      // The same record a normal submit keeps: integrity signals and, past
      // the strike limit, why the attempt ended.
      const proctoring = submission.proctoring;
      await getDb()
        .update(submissions)
        .set({
          integrity: parseIntegrity(text(formData, "integrity")),
          ...(proctoring && proctoring.strikes >= proctorStrikeLimit
            ? { proctoring: { ...proctoring, endedForLeaving: true } }
            : {}),
        })
        .where(and(eq(submissions.id, submission.id), eq(submissions.status, "started")));
    }
    await closeAttempt(
      submission,
      challenge,
      late ? null : text(formData, "answer").slice(0, maxAnswerLength),
    );
    revalidatePath("/seeker/dashboard");
    redirect(`/challenges/${challenge.id}`);
  }

  const parsed = submissionSchema.safeParse({
    answer: text(formData, "answer"),
    runOutput: text(formData, "runOutput") || undefined,
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const runOutput = parsed.data.runOutput ?? null;
  // Left the test as many times as allowed: graded all the same, with the
  // reason it ended kept for the company.
  const proctoring = submission.proctoring;
  await getDb()
    .update(submissions)
    .set({
      ...(proctoring && proctoring.strikes >= proctorStrikeLimit
        ? { proctoring: { ...proctoring, endedForLeaving: true } }
        : {}),
      status: "submitted",
      code: parsed.data.answer,
      runOutput,
      integrity: parseIntegrity(text(formData, "integrity")),
      submittedAt: new Date(),
    })
    .where(eq(submissions.id, submission.id));

  await gradeAndStore(submission.id, challenge, parsed.data.answer, runOutput);

  revalidatePath("/seeker/dashboard");
  // Graded submissions continue on the challenge page with the defence round;
  // a grading failure lands on the result page with a retry.
  redirect(`/challenges/${challenge.id}`);
}

export async function submitDefense(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge) return { message: "Sign in as a job seeker to answer." };

  const submission = await getSubmission(challenge.id, account.id);
  if (
    !submission ||
    submission.status !== "defending" ||
    !submission.defense ||
    submission.codeScore == null
  ) {
    return { message: "There is no defence round waiting on this challenge." };
  }
  if (submission.defense.answeredAt || !submission.defense.questions.length)
    redirect(`/challenges/${challenge.id}`);

  // Answers that arrive after the deadline (plus grace) do not count.
  const expired = defenseExpired(submission.defense);
  const answers = submission.defense.questions.map((_, index) =>
    expired
      ? ""
      : (defenseAnswerSchema.safeParse(text(formData, `answer_${index}`)).data ?? ""),
  );
  const defense: Defense = {
    ...submission.defense,
    questions: submission.defense.questions.map((question, index) => ({
      ...question,
      answer: answers[index] || null,
    })),
    answeredAt: new Date().toISOString(),
    integrity: parseIntegrity(text(formData, "integrity")),
  };
  await getDb()
    .update(submissions)
    .set({ defense })
    .where(eq(submissions.id, submission.id));

  const settled = await gradeDefenseAndSettle({
    submissionId: submission.id,
    userId: account.id,
    challenge,
    codeScore: submission.codeScore,
    code: submission.code ?? "",
    defense,
  });

  revalidatePath("/seeker/dashboard");
  redirect(
    settled ? `/challenges/${challenge.id}/result` : `/challenges/${challenge.id}`,
  );
}

// Fetches the questions for a round that opened without them because the
// writer was busy. The clock starts once they exist.
export async function prepareDefense(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge) return { message: "Sign in as a job seeker to continue." };

  const submission = await getSubmission(challenge.id, account.id);
  if (
    !submission ||
    submission.status !== "defending" ||
    !submission.defense ||
    !submission.code
  ) {
    return { message: "There is no defence round waiting on this challenge." };
  }
  if (submission.defense.questions.length) redirect(`/challenges/${challenge.id}`);
  if (!(await takeAllowance(account.id, "grading")))
    return { message: limitMessage("grading") };

  const questions = await writeQuestions(challenge, submission.code);
  if (!questions) return { message: "Still busy. Give it a moment and try again." };

  const defense: Defense = {
    ...submission.defense,
    questions: asked(questions),
    askedAt: new Date().toISOString(),
  };
  await getDb()
    .update(submissions)
    .set({ defense })
    .where(eq(submissions.id, submission.id));
  redirect(`/challenges/${challenge.id}`);
}

// Settles a defence that is answered but ungraded (the grader was down) or
// that ran out of time without answers.
export async function finalizeDefense(formData: FormData) {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge) return;

  const submission = await getSubmission(challenge.id, account.id);
  if (
    !submission ||
    submission.status !== "defending" ||
    !submission.defense ||
    submission.codeScore == null
  )
    return;
  if (!submission.defense.questions.length) return;
  if (!submission.defense.answeredAt && !defenseExpired(submission.defense)) return;

  const defense: Defense = submission.defense.answeredAt
    ? submission.defense
    : { ...submission.defense, answeredAt: new Date().toISOString() };
  const settled = await gradeDefenseAndSettle({
    submissionId: submission.id,
    userId: account.id,
    challenge,
    codeScore: submission.codeScore,
    code: submission.code ?? "",
    defense,
  });

  revalidatePath("/seeker/dashboard");
  if (settled) redirect(`/challenges/${challenge.id}/result`);
}

// Called by the editor every half minute while an attempt is open.
const leaveSchema = z.object({
  challengeId: z.uuid(),
  kind: z.enum(["tab", "window", "fullscreen", "exit"]),
});

// One time the candidate left a proctored attempt. Returns the strikes so
// far, so the page can warn or, at the limit, submit.
export async function recordLeave(input: {
  challengeId: string;
  kind: Proctoring["events"][number]["kind"];
}): Promise<{ strikes: number } | null> {
  const parsed = leaveSchema.safeParse(input);
  const account = await seekerAccount();
  if (!parsed.success || !account) return null;

  const challenge = await getChallenge(parsed.data.challengeId);
  const submission = challenge && (await getSubmission(challenge.id, account.id));
  if (!challenge || !submission || !proctored(challenge)) return null;
  if (submission.status !== "started") return null;
  if (Date.now() > attemptDeadline(submission, challenge) + graceMs) return null;

  // In one statement, so two events landing together both count.
  const event = { kind: parsed.data.kind, at: new Date().toISOString() };
  const [row] = await getDb()
    .update(submissions)
    .set({
      proctoring: sql`jsonb_build_object(
        'strikes', coalesce((${submissions.proctoring}->>'strikes')::int, 0) + 1,
        'events', coalesce(${submissions.proctoring}->'events', '[]'::jsonb) || ${JSON.stringify([event])}::jsonb,
        'endedForLeaving', false
      )`,
    })
    .where(and(eq(submissions.id, submission.id), eq(submissions.status, "started")))
    .returning({ proctoring: submissions.proctoring });
  return row?.proctoring ? { strikes: row.proctoring.strikes } : null;
}

const frameSchema = z.object({
  challengeId: z.uuid(),
  motion: z.number().int().min(0).max(100),
  image: z
    .string()
    .max(80_000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
});

const frameCap = 1200;
const snapshotCap = 500;

// A webcam still from a proctored attempt.
export async function recordFrame(input: {
  challengeId: string;
  motion: number;
  image: string;
}) {
  const parsed = frameSchema.safeParse(input);
  const account = await seekerAccount();
  if (!parsed.success || !account) return;

  const challenge = await getChallenge(parsed.data.challengeId);
  const submission = challenge && (await getSubmission(challenge.id, account.id));
  if (!challenge || !submission || !proctored(challenge)) return;
  if (submission.status !== "started") return;
  if (Date.now() > attemptDeadline(submission, challenge) + graceMs) return;

  // The page sends at most one every few seconds; anything faster is dropped.
  // Past a busy hour's worth the gap widens, and there is a hard ceiling, so
  // a script cannot fill the database with one attempt.
  const [stats] = await getDb()
    .select({ total: count(), last: max(proctorFrames.takenAt) })
    .from(proctorFrames)
    .where(eq(proctorFrames.submissionId, submission.id));
  const gap = stats.total >= frameCap / 2 ? 30_000 : 2000;
  if (stats.total >= frameCap) return;
  if (stats.last && Date.now() - stats.last.getTime() < gap) return;

  await getDb().insert(proctorFrames).values({
    submissionId: submission.id,
    motion: parsed.data.motion,
    image: parsed.data.image,
  });
}

// The webcam stills of one attempt, for the company that owns the role.
export async function loadFrames(submissionId: string) {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const company = account?.role === "recruiter" ? account.company : null;
  if (!company || !z.uuid().safeParse(submissionId).success) return [];

  const submission = await getSubmissionForCompany(submissionId, company.id);
  if (!submission) return [];

  const rows = await getDb()
    .select()
    .from(proctorFrames)
    .where(eq(proctorFrames.submissionId, submission.id))
    .orderBy(asc(proctorFrames.takenAt));
  return rows.map((row) => ({
    id: row.id,
    takenAt: row.takenAt.toISOString(),
    motion: row.motion,
    image: row.image,
  }));
}

export async function recordSnapshot(input: {
  challengeId: string;
  code: string;
  leaving?: boolean;
}) {
  const parsed = snapshotSchema.safeParse(input);
  const account = await seekerAccount();
  if (!parsed.success || !account) return;

  const submission = await getSubmission(parsed.data.challengeId, account.id);
  if (!submission || submission.status !== "started") return;
  // After the clock, nothing new counts towards the answer.
  const challenge = await getChallenge(parsed.data.challengeId);
  if (!challenge || Date.now() > attemptDeadline(submission, challenge) + graceMs) return;

  // Nothing new to keep: the editor did not change, or a reload re-sent the
  // draft it had just restored.
  // Leaving the page saves at once, but never more than every 2 seconds, and
  // one attempt keeps at most a few hundred drafts.
  const last = await lastSnapshot(submission.id);
  if (
    last &&
    (last.code === parsed.data.code ||
      Date.now() - last.takenAt.getTime() < (parsed.data.leaving ? 2000 : 20_000))
  )
    return;
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(submissionSnapshots)
    .where(eq(submissionSnapshots.submissionId, submission.id));
  if (total >= snapshotCap) return;

  await getDb().insert(submissionSnapshots).values({
    submissionId: submission.id,
    chars: parsed.data.code.length,
    code: parsed.data.code,
  });
}

// The attempt, snapshot by snapshot, for the company that owns the role.
export async function loadSnapshots(submissionId: string) {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const company = account?.role === "recruiter" ? account.company : null;
  if (!company || !z.uuid().safeParse(submissionId).success) return [];

  const submission = await getSubmissionForCompany(submissionId, company.id);
  if (!submission) return [];

  const rows = await listSnapshots(submission.id);
  const points = rows.map((row) => ({
    takenAt: row.takenAt.toISOString(),
    chars: row.chars,
    code: row.code,
  }));
  if (submission.code && submission.submittedAt) {
    points.push({
      takenAt: submission.submittedAt.toISOString(),
      chars: submission.code.length,
      code: submission.code,
    });
  }
  return points;
}

export async function retryEvaluation(formData: FormData) {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge) return;

  const submission = await getSubmission(challenge.id, account.id);
  if (
    !submission?.code ||
    (submission.status !== "failed" && submission.status !== "submitted")
  )
    return;
  if (!(await takeAllowance(account.id, "grading")))
    redirect(`/challenges/${challenge.id}/result?retry=limit`);

  const graded = await gradeAndStore(
    submission.id,
    challenge,
    submission.code,
    submission.runOutput,
  );
  revalidatePath("/seeker/dashboard");
  // Graded, the next step is the explain round; still busy, the result page
  // says so instead of looking unchanged.
  redirect(
    graded
      ? `/challenges/${challenge.id}`
      : `/challenges/${challenge.id}/result?retry=busy`,
  );
}
