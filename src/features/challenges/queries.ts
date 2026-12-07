import { cache } from "react";
import { and, asc, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  challenges,
  jobs,
  skillScores,
  submissionSnapshots,
  submissions,
  users,
} from "@/db/schema";
import { applicantColumns } from "@/features/auth/profile-completion";
import { isUuid } from "@/lib/uuid";

export function listJobChallenges(jobId: string) {
  return getDb().query.challenges.findMany({
    where: and(
      eq(challenges.jobId, jobId),
      eq(challenges.active, true),
      isNull(challenges.liveForUserId),
    ),
    orderBy: [asc(challenges.position)],
  });
}

export const getChallenge = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const challenge = await getDb().query.challenges.findFirst({
    where: eq(challenges.id, id),
    with: { job: { with: { company: true } } },
  });
  return challenge ?? null;
});

export const getSubmission = cache(async (challengeId: string, userId: string) => {
  const submission = await getDb().query.submissions.findFirst({
    where: and(eq(submissions.challengeId, challengeId), eq(submissions.userId, userId)),
  });
  return submission ?? null;
});

export async function lastSnapshot(submissionId: string) {
  const row = await getDb().query.submissionSnapshots.findFirst({
    where: eq(submissionSnapshots.submissionId, submissionId),
    columns: { takenAt: true, code: true },
    orderBy: [desc(submissionSnapshots.takenAt)],
  });
  return row ?? null;
}

export function listSnapshots(submissionId: string) {
  return getDb().query.submissionSnapshots.findMany({
    where: eq(submissionSnapshots.submissionId, submissionId),
    columns: { takenAt: true, chars: true, code: true },
    orderBy: [asc(submissionSnapshots.takenAt)],
  });
}

// A submission on one of the company's own roles, or null.
export async function getSubmissionForCompany(submissionId: string, companyId: string) {
  if (!isUuid(submissionId)) return null;
  const submission = await getDb().query.submissions.findFirst({
    where: eq(submissions.id, submissionId),
    columns: { id: true, code: true, submittedAt: true },
    with: { challenge: { with: { job: { columns: { companyId: true } } } } },
  });
  return submission && submission.challenge.job.companyId === companyId
    ? submission
    : null;
}

export async function submissionsForJob(jobId: string, userId: string) {
  const db = getDb();
  const jobChallengeIds = db
    .select({ id: challenges.id })
    .from(challenges)
    .where(eq(challenges.jobId, jobId));
  const [allChallenges, rows] = await db.batch([
    db.query.challenges.findMany({
      // The role's own challenges, plus a live round if it was sent to this
      // candidate.
      where: and(
        eq(challenges.jobId, jobId),
        or(isNull(challenges.liveForUserId), eq(challenges.liveForUserId, userId)),
      ),
      orderBy: [
        desc(challenges.active),
        asc(challenges.createdAt),
        asc(challenges.position),
      ],
    }),
    db.query.submissions.findMany({
      where: and(
        eq(submissions.userId, userId),
        inArray(submissions.challengeId, jobChallengeIds),
      ),
    }),
  ]);
  if (!allChallenges.length) return { challenges: allChallenges, byChallenge: new Map() };

  const byChallenge = new Map(rows.map((row) => [row.challengeId, row]));
  const visible = allChallenges.filter((c) => c.active || byChallenge.has(c.id));

  return { challenges: visible, byChallenge };
}

export async function listJobSubmissions(jobId: string) {
  const db = getDb();
  const rows = await db.query.submissions.findMany({
    where: inArray(
      submissions.challengeId,
      db
        .select({ id: challenges.id })
        .from(challenges)
        .where(eq(challenges.jobId, jobId)),
    ),
    with: {
      challenge: {
        columns: {
          id: true,
          title: true,
          skill: true,
          language: true,
          active: true,
          rubric: true,
          mode: true,
          answerKey: true,
          liveForUserId: true,
        },
      },
      user: {
        columns: { id: true, name: true, handle: true, email: true, emailVerified: true },
        with: {
          seekerProfile: {
            columns: applicantColumns,
          },
          skillScores: { columns: { id: true }, limit: 1 },
        },
      },
      snapshots: {
        columns: { chars: true, takenAt: true },
        orderBy: (snapshot, { asc }) => [asc(snapshot.takenAt)],
      },
    },
    orderBy: [desc(submissions.startedAt)],
  });

  type Row = (typeof rows)[number];
  const byUser = new Map<string, { user: Row["user"]; submissions: Row[] }>();
  for (const row of rows) {
    const entry = byUser.get(row.userId) ?? { user: row.user, submissions: [] };
    entry.submissions.push(row);
    byUser.set(row.userId, entry);
  }

  // Ranked on the self-paced work everyone did; a live round is one
  // candidate's extra reading.
  const best = (list: Row[]) =>
    list.reduce(
      (max, row) => (row.challenge.liveForUserId ? max : Math.max(max, row.score ?? -1)),
      -1,
    );
  return [...byUser.values()].sort((a, b) => best(b.submissions) - best(a.submissions));
}

export function countJobSubmissionsQuery(jobId: string) {
  return getDb()
    .select({ total: count() })
    .from(submissions)
    .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
    .where(eq(challenges.jobId, jobId));
}

export async function countJobSubmissions(jobId: string) {
  const [{ total }] = await countJobSubmissionsQuery(jobId);
  return total;
}

export async function listUserSubmissions(userId: string, limit = 10) {
  return getDb().query.submissions.findMany({
    where: eq(submissions.userId, userId),
    with: { challenge: { with: { job: { columns: { title: true, slug: true } } } } },
    orderBy: [desc(submissions.startedAt)],
    limit,
  });
}

// Every attempt with its scores and none of its code, newest first: light
// enough for the dashboard to chart all of them.
export function listUserAttempts(userId: string) {
  return getDb()
    .select({
      id: submissions.id,
      challengeId: submissions.challengeId,
      status: submissions.status,
      score: submissions.score,
      codeScore: submissions.codeScore,
      authorship: submissions.authorship,
      startedAt: submissions.startedAt,
      submittedAt: submissions.submittedAt,
      title: challenges.title,
      skill: challenges.skill,
      live: sql<boolean>`${challenges.liveForUserId} is not null`,
      mode: challenges.mode,
      timeLimitMinutes: challenges.timeLimitMinutes,
      warnings: sql<number>`coalesce((${submissions.proctoring}->>'strikes')::int, 0)`,
      endedEarly: sql<boolean>`coalesce((${submissions.proctoring}->>'endedForLeaving')::boolean, false)`,
      pastes: sql<number>`coalesce((${submissions.integrity}->>'pasteAttempts')::int, 0)`,
      explain: sql<number | null>`(${submissions.defense}->>'score')::int`,
      jobTitle: jobs.title,
      jobId: jobs.id,
      jobSlug: jobs.slug,
      jobStatus: jobs.status,
    })
    .from(submissions)
    .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
    .innerJoin(jobs, eq(challenges.jobId, jobs.id))
    .where(eq(submissions.userId, userId))
    .orderBy(desc(submissions.startedAt))
    .limit(200);
}

export async function listUserSkillScores(userId: string) {
  return getDb().query.skillScores.findMany({
    where: eq(skillScores.userId, userId),
    orderBy: [desc(skillScores.score)],
  });
}

export const getPortfolio = cache(async (handle: string) => {
  const user = await getDb().query.users.findFirst({
    where: and(eq(users.handle, handle), eq(users.role, "seeker")),
    with: { seekerProfile: true, skillScores: { orderBy: [desc(skillScores.score)] } },
  });
  if (!user) return null;

  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(submissions)
    .where(and(eq(submissions.userId, user.id), eq(submissions.status, "evaluated")));

  return { ...user, evaluatedCount: total };
});
