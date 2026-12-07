"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { revalidateBoard } from "@/features/jobs/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import {
  applicationEvents,
  applications,
  challenges,
  companies,
  jobs,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";
import { emailCompany } from "@/features/companies/email";
import { generateLiveChallenge } from "@/features/challenges/generator";
import { getOpenJobBySlug } from "@/features/jobs/queries";
import {
  applicantNotice,
  liveRoundNotice,
  stageNotice,
} from "@/features/notifications/messages";
import { notifyTeam, notifyUser } from "@/features/notifications/notify";
import { seekerInbox } from "@/features/settings/queries";
import { GroqUnavailableError } from "@/lib/ai/groq";
import { liveRoundMinutes, liveRoundStages } from "@/lib/constants";
import { sendEmail } from "@/lib/email/send";
import {
  liveRoundEmail,
  newApplicantEmail,
  stageChangedEmail,
} from "@/lib/email/templates";

import { getApplication, getCompanyApplication, jobSkillScore } from "./queries";
import { applySchema, bulkStageSchema, stageChangeSchema } from "./schemas";

export type ApplyState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
} | null;
export type StageState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  saved?: number;
} | null;
export type LiveRoundState = { message?: string; sent?: boolean } | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

type Recruiter = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> & {
  company: NonNullable<
    NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>["company"]
  >;
};

async function account(role: "seeker" | "recruiter") {
  const { isAuthenticated } = await auth();
  const current = isAuthenticated ? await getCurrentUser() : null;
  return current?.role === role ? current : null;
}

function revalidateApplicationPaths(jobId: string, slug: string) {
  revalidatePath("/seeker/applications");
  revalidatePath("/seeker/dashboard");
  revalidatePath("/recruiter/dashboard");
  revalidatePath(`/recruiter/jobs/${jobId}`);
  revalidatePath(`/recruiter/jobs/${jobId}/applicants`);
  revalidatePath(`/jobs/${slug}`);
  revalidatePath(`/jobs/${slug}/challenges`);
  revalidatePath("/jobs");
  revalidateBoard();
}

export async function applyToJob(
  _previous: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  const seeker = await account("seeker");
  if (!seeker) return { message: "Sign in as a job seeker to apply." };

  const job = await getOpenJobBySlug(text(formData, "slug"));
  if (!job) return { message: "This role is no longer open." };

  if (await getApplication(job.id, seeker.id)) redirect("/seeker/applications");

  const { score, complete, remaining } = await jobSkillScore(job.id, seeker.id);
  if (!complete) {
    return {
      message: remaining
        ? `Finish the ${remaining} challenge${remaining === 1 ? "" : "s"} left for this role before applying.`
        : "This role has no challenges yet, so it cannot take applications.",
    };
  }

  const parsed = applySchema.safeParse({ note: text(formData, "note") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const db = getDb();
  const [application] = await db
    .insert(applications)
    .values({
      jobId: job.id,
      userId: seeker.id,
      skillScore: score,
      note: parsed.data.note,
    })
    .returning({ id: applications.id });
  await db
    .insert(applicationEvents)
    .values({ applicationId: application.id, toStage: "applied", actorId: seeker.id });

  const recruiter = await db.query.users.findFirst({
    where: eq(users.id, job.company.userId),
  });
  if (recruiter) {
    await sendEmail({
      to: recruiter.email,
      ...newApplicantEmail({
        recruiterName: recruiter.name,
        seekerName: seeker.name,
        jobTitle: job.title,
        jobId: job.id,
        skillScore: score,
        note: parsed.data.note,
      }),
    });
  }

  await notifyTeam(
    job.companyId,
    applicantNotice({
      seekerName: seeker.name,
      jobTitle: job.title,
      jobId: job.id,
      skillScore: score,
    }),
  );

  revalidateApplicationPaths(job.id, job.slug);
  redirect("/seeker/applications");
}

async function transition(
  applicationId: string,
  recruiter: Recruiter,
  stage: z.infer<typeof stageChangeSchema>["stage"],
  reason: string,
) {
  const companyName = recruiter.company.name;
  const actorId = recruiter.id;
  const row = await getCompanyApplication(applicationId, recruiter.company.id);
  if (!row || row.application.status === stage) return null;

  const now = new Date();
  const db = getDb();
  await db.batch([
    db
      .update(applications)
      .set({
        status: stage,
        reason,
        stageChangedAt: now,
        firstResponseAt: row.application.firstResponseAt ?? now,
        updatedAt: now,
      })
      .where(eq(applications.id, applicationId)),
    db.insert(applicationEvents).values({
      applicationId,
      fromStage: row.application.status,
      toStage: stage,
      reason,
      actorId,
    }),
  ]);

  await notifyUser(
    row.application.userId,
    stageNotice({ companyName, jobTitle: row.jobTitle, stage, reason }),
  );

  const seeker = await seekerInbox(row.application.userId, "updates");
  if (seeker) {
    await sendEmail({
      to: seeker.email,
      ...stageChangedEmail({
        seekerName: seeker.name,
        jobTitle: row.jobTitle,
        company: emailCompany(recruiter.company),
        from: row.application.status,
        stage,
        reason,
        by: { name: recruiter.name, title: recruiter.jobTitle },
        skillScore: row.application.skillScore,
        appliedAt: row.application.appliedAt,
      }),
    });
  }
  return row;
}

export async function moveStage(
  _previous: StageState,
  formData: FormData,
): Promise<StageState> {
  const recruiter = await account("recruiter");
  if (!recruiter?.company) return { message: "Sign in as a recruiter." };

  const parsed = stageChangeSchema.safeParse({
    applicationId: text(formData, "applicationId"),
    stage: text(formData, "stage"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const row = await transition(
    parsed.data.applicationId,
    recruiter as Recruiter,
    parsed.data.stage,
    parsed.data.reason,
  );
  if (!row) return { message: "That application is already at this stage." };

  const job = await getDb().query.jobs.findFirst({
    where: eq(jobs.id, row.jobId),
    columns: { slug: true },
  });
  revalidateApplicationPaths(row.jobId, job?.slug ?? "");
  return { saved: 1 };
}

export async function bulkMoveStage(
  _previous: StageState,
  formData: FormData,
): Promise<StageState> {
  const recruiter = await account("recruiter");
  if (!recruiter?.company) return { message: "Sign in as a recruiter." };

  const parsed = bulkStageSchema.safeParse({
    ids: formData.getAll("ids").filter((id): id is string => typeof id === "string"),
    stage: text(formData, "stage"),
    reason: text(formData, "reason"),
  });
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return { errors, message: errors.ids?.[0] };
  }

  let saved = 0;
  let jobId: string | null = null;
  for (const id of parsed.data.ids) {
    const row = await transition(
      id,
      recruiter as Recruiter,
      parsed.data.stage,
      parsed.data.reason,
    );
    if (row) {
      saved += 1;
      jobId = row.jobId;
    }
  }

  if (jobId) {
    const job = await getDb().query.jobs.findFirst({
      where: eq(jobs.id, jobId),
      columns: { slug: true },
    });
    revalidateApplicationPaths(jobId, job?.slug ?? "");
  }
  return { saved };
}

// A company asks a finalist for one more reading: a short task written on the
// spot, so it cannot have been seen or prepared, taken in one sitting.
export async function requestLiveRound(
  _previous: LiveRoundState,
  formData: FormData,
): Promise<LiveRoundState> {
  const recruiter = await account("recruiter");
  if (!recruiter?.company) return { message: "Sign in as a recruiter." };

  const row = await getCompanyApplication(
    text(formData, "applicationId"),
    recruiter.company.id,
  );
  if (!row) return { message: "That application is not on one of your roles." };
  const { application } = row;
  if (application.liveChallengeId)
    return { message: "A live round was already requested." };
  if (!liveRoundStages.some((stage) => stage === application.status))
    return { message: "Live rounds are for shortlisted and interview-stage candidates." };

  const db = getDb();
  const [job, seen] = await Promise.all([
    db.query.jobs.findFirst({ where: eq(jobs.id, row.jobId) }),
    db
      .select({ title: challenges.title })
      .from(challenges)
      .where(eq(challenges.jobId, row.jobId)),
  ]);
  if (!job || job.status === "archived") return { message: "This role is archived." };

  let task: Awaited<ReturnType<typeof generateLiveChallenge>>;
  try {
    task = await generateLiveChallenge(
      job,
      seen.map((challenge) => challenge.title),
    );
  } catch (error) {
    if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
      throw error;
    return { message: "The task writer is busy. Try again in a moment." };
  }

  const [challenge] = await db
    .insert(challenges)
    .values({ ...task, jobId: job.id, liveForUserId: application.userId, position: 100 })
    .returning({ id: challenges.id });
  const now = new Date();
  const claimed = await db
    .update(applications)
    .set({ liveChallengeId: challenge.id, liveRequestedAt: now, updatedAt: now })
    .where(and(eq(applications.id, application.id), isNull(applications.liveChallengeId)))
    .returning({ id: applications.id });
  if (!claimed.length) {
    // A second click got there first.
    await db.delete(challenges).where(eq(challenges.id, challenge.id));
    return { message: "A live round was already requested." };
  }

  await notifyUser(
    application.userId,
    liveRoundNotice({
      companyName: recruiter.company.name,
      jobTitle: job.title,
      minutes: liveRoundMinutes,
      challengeId: challenge.id,
    }),
  );

  const seeker = await seekerInbox(application.userId, "updates");
  if (seeker) {
    await sendEmail({
      to: seeker.email,
      ...liveRoundEmail({
        seekerName: seeker.name,
        jobTitle: job.title,
        company: emailCompany(recruiter.company),
        minutes: liveRoundMinutes,
        challengeId: challenge.id,
        by: { name: recruiter.name, title: recruiter.jobTitle },
      }),
    });
  }

  revalidateApplicationPaths(job.id, job.slug);
  return { sent: true };
}

export async function markNudged(ids: string[]) {
  if (!ids.length) return;
  await getDb()
    .update(applications)
    .set({ nudgedAt: new Date() })
    .where(inArray(applications.id, ids));
}

export async function recruiterForCompany(companyId: string) {
  const company = await getDb().query.companies.findFirst({
    where: and(eq(companies.id, companyId)),
  });
  if (!company) return null;
  return getDb().query.users.findFirst({ where: eq(users.id, company.userId) });
}
