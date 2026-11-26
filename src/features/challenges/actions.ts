"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { challenges, submissionSnapshots, submissions, type Defense } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";
import { getCompanyJob } from "@/features/jobs/queries";
import { GroqUnavailableError } from "@/lib/ai/groq";

import { generateDefenseQuestions } from "./defense";
import { evaluateSubmission } from "./evaluator";
import { generateChallenges } from "./generator";
import {
  countJobSubmissions,
  getChallenge,
  getSubmission,
  getSubmissionForCompany,
  lastSnapshot,
  listSnapshots,
} from "./queries";
import {
  defenseAnswerSchema,
  integritySchema,
  snapshotSchema,
  submissionSchema,
} from "./schemas";
import { defenseExpired } from "./authorship";
import { gradeDefenseAndSettle, settleSubmission } from "./settle";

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

export async function createChallengesForJob(job: {
  id: string;
  title: string;
  description: string;
  skills: string[];
}) {
  const generated = await generateChallenges(job);
  await getDb()
    .insert(challenges)
    .values(generated.map((challenge) => ({ ...challenge, jobId: job.id })));
  return generated.length;
}

export async function regenerateChallenges(formData: FormData) {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  const company = account?.role === "recruiter" ? account.company : null;
  const job = company ? await getCompanyJob(text(formData, "jobId"), company.id) : null;
  if (!job || job.status === "archived") return;

  const db = getDb();
  if ((await countJobSubmissions(job.id)) > 0) {
    await db
      .update(challenges)
      .set({ active: false })
      .where(and(eq(challenges.jobId, job.id), eq(challenges.custom, false)));
  } else {
    await db
      .delete(challenges)
      .where(and(eq(challenges.jobId, job.id), eq(challenges.custom, false)));
  }
  await createChallengesForJob(job);

  revalidatePath(`/recruiter/jobs/${job.id}`);
  revalidatePath(`/jobs/${job.slug}/challenges`);
  redirect(`/recruiter/jobs/${job.id}`);
}

export async function startChallenge(formData: FormData) {
  const account = await seekerAccount();
  const challenge = await getChallenge(text(formData, "challengeId"));
  if (!account || !challenge || !challenge.active || challenge.job.status !== "open")
    return;

  const existing = await getSubmission(challenge.id, account.id);
  if (!existing) {
    await getDb()
      .insert(submissions)
      .values({ challengeId: challenge.id, userId: account.id });
  }

  redirect(`/challenges/${challenge.id}`);
}

async function gradeAndStore(
  submissionId: string,
  challenge: NonNullable<Awaited<ReturnType<typeof getChallenge>>>,
  userId: string,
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
    // question writer is down, settle on the attempt signals alone rather
    // than leave them waiting on our outage.
    let questions: string[] | null = null;
    try {
      questions = await generateDefenseQuestions({ challenge, code: answer });
    } catch (error) {
      if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
        throw error;
    }
    if (questions) {
      const defense: Defense = {
        questions: questions.map((question) => ({
          question,
          answer: null,
          score: null,
          note: null,
        })),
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
    } else {
      await settleSubmission({
        submissionId,
        userId,
        challenge,
        codeScore: result.score,
        defense: null,
      });
    }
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

  await gradeAndStore(
    submission.id,
    challenge,
    account.id,
    parsed.data.answer,
    runOutput,
  );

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
  if (submission.defense.answeredAt) redirect(`/challenges/${challenge.id}`);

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

  await gradeAndStore(
    submission.id,
    challenge,
    account.id,
    submission.code,
    submission.runOutput,
  );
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
