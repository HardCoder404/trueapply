"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { challenges, submissionSnapshots, submissions, type Defense } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { GroqUnavailableError } from "@/lib/ai/groq";

import { generateDefenseQuestions } from "./defense";
import { writerUnavailable } from "./ensure";
import { evaluateSubmission } from "./evaluator";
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
} from "./schemas";
import { defenseExpired } from "./authorship";
import { gradeDefenseAndSettle } from "./settle";

export type SubmissionState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
} | null;

const graceMs = 60_000;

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
  if (!existing) {
    await getDb()
      .insert(submissions)
      .values({ challengeId: challenge.id, userId: account.id });
  }

  redirect(`/challenges/${challenge.id}`);
}

type LoadedChallenge = NonNullable<Awaited<ReturnType<typeof getChallenge>>>;

// The questions for the explain-your-code round, or null when the writer is
// unavailable.
async function writeQuestions(challenge: LoadedChallenge, code: string) {
  try {
    return await generateDefenseQuestions({ challenge, code });
  } catch (error) {
    if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
      throw error;
    return null;
  }
}

const asked = (questions: string[]) =>
  questions.map((question) => ({ question, answer: null, score: null, note: null }));

async function gradeAndStore(
  submissionId: string,
  challenge: LoadedChallenge,
  answer: string,
  runOutput: string | null,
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

    // The code is graded; now the candidate has to explain it. If the
    // question writer is down the round still opens, without questions, and
    // the candidate fetches them when the writer is back (prepareDefense).
    // Skipping the round instead would let a busy model wave everyone through.
    const questions = await writeQuestions(challenge, answer);
    const defense: Defense = {
      questions: asked(questions ?? []),
      askedAt: new Date().toISOString(),
      answeredAt: null,
      integrity: null,
      score: null,
      summary: null,
    };
    await db
      .update(submissions)
      .set({ status: "defending", defense })
      .where(eq(submissions.id, submissionId));
    return true;
  } catch (error) {
    if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
      throw error;
    await db
      .update(submissions)
      .set({ status: "failed" })
      .where(eq(submissions.id, submissionId));
    return false;
  }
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

  const parsed = submissionSchema.safeParse({
    answer: text(formData, "answer"),
    runOutput: text(formData, "runOutput") || undefined,
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const deadline =
    submission.startedAt.getTime() + challenge.timeLimitMinutes * 60_000 + graceMs;
  if (Date.now() > deadline) {
    await getDb()
      .update(submissions)
      .set({ status: "failed" })
      .where(eq(submissions.id, submission.id));
    return { message: "Time is up for this challenge. The attempt has been closed." };
  }

  const runOutput = parsed.data.runOutput ?? null;
  await getDb()
    .update(submissions)
    .set({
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
export async function recordSnapshot(input: { challengeId: string; code: string }) {
  const parsed = snapshotSchema.safeParse(input);
  const account = await seekerAccount();
  if (!parsed.success || !account) return;

  const submission = await getSubmission(parsed.data.challengeId, account.id);
  if (!submission || submission.status !== "started") return;

  // Nothing new to keep: the editor did not change, or a reload re-sent the
  // draft it had just restored.
  const last = await lastSnapshot(submission.id);
  if (
    last &&
    (last.code === parsed.data.code || Date.now() - last.takenAt.getTime() < 20_000)
  )
    return;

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

  await gradeAndStore(submission.id, challenge, submission.code, submission.runOutput);
  revalidatePath("/seeker/dashboard");
  redirect(`/challenges/${challenge.id}/result`);
}

export async function abandonChallenge(formData: FormData) {
  const account = await seekerAccount();
  if (!account) return;
  await getDb()
    .update(submissions)
    .set({ status: "failed" })
    .where(
      and(
        eq(submissions.challengeId, text(formData, "challengeId")),
        eq(submissions.userId, account.id),
        eq(submissions.status, "started"),
      ),
    );
  redirect("/seeker/dashboard");
}
