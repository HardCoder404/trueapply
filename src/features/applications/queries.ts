import { cache } from "react";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lt,
  max,
  ne,
  sql,
} from "drizzle-orm";

import { getDb } from "@/db";
import { applications, challenges, jobs, submissions } from "@/db/schema";
import { applicantColumns } from "@/features/auth/profile-completion";
import { listJobChallenges } from "@/features/challenges/queries";
import { recruiterResponseWindowDays } from "@/lib/constants";

import type { ApplicantFilters } from "./schemas";

const windowMs = recruiterResponseWindowDays * 86_400_000;

export const jobSkillScore = cache(async (jobId: string, userId: string) => {
  const rows = await getDb()
    .select({
      challengeId: challenges.id,
      title: challenges.title,
      skill: challenges.skill,
      score: submissions.score,
    })
    .from(submissions)
    .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
    .where(
      and(
        eq(challenges.jobId, jobId),
        eq(submissions.userId, userId),
        eq(submissions.status, "evaluated"),
        // A live round is scored for one company and kept out of the average.
        isNull(challenges.liveForUserId),
      ),
    )
    .orderBy(asc(challenges.position));

  const scored = rows.filter(
    (row): row is typeof row & { score: number } => row.score != null,
  );
  const score = scored.length
    ? Math.round(scored.reduce((sum, row) => sum + row.score, 0) / scored.length)
    : null;

  // Applying takes every challenge the role sets now, so one easy pick
  // cannot stand in for the whole score.
  const done = new Set(scored.map((row) => row.challengeId));
  const required = await listJobChallenges(jobId);
  const remaining = required.filter((challenge) => !done.has(challenge.id)).length;

  return {
    score,
    challenges: scored,
    required: required.length,
    remaining,
    complete: required.length > 0 && remaining === 0,
  };
});

export const getApplication = cache(async (jobId: string, userId: string) => {
  const application = await getDb().query.applications.findFirst({
    where: and(eq(applications.jobId, jobId), eq(applications.userId, userId)),
  });
  return application ?? null;
});

type Attempt = Pick<typeof submissions.$inferSelect, "challengeId" | "status" | "score">;

// Where a requested live round stands: not started yet, somewhere in the
// attempt, or scored.
export type LiveRound = {
  challengeId: string;
  status: Attempt["status"] | "requested";
  score: number | null;
};

function liveRound(challengeId: string | null, attempts: Map<string, Attempt>) {
  if (!challengeId) return null;
  const attempt = attempts.get(challengeId);
  const round: LiveRound = {
    challengeId,
    status: attempt?.status ?? "requested",
    score: attempt?.score ?? null,
  };
  return round;
}

// A live challenge has one candidate, so its attempts are that candidate's.
async function liveAttempts(challengeIds: string[]) {
  if (!challengeIds.length) return new Map<string, Attempt>();
  const rows = await getDb()
    .select({
      challengeId: submissions.challengeId,
      status: submissions.status,
      score: submissions.score,
    })
    .from(submissions)
    .where(inArray(submissions.challengeId, challengeIds));
  return new Map(rows.map((row) => [row.challengeId, row]));
}

const liveIds = (rows: Array<{ liveChallengeId: string | null }>) =>
  rows.flatMap((row) => (row.liveChallengeId ? [row.liveChallengeId] : []));

export async function listSeekerApplications(userId: string) {
  const rows = await getDb().query.applications.findMany({
    where: eq(applications.userId, userId),
    with: {
      job: {
        columns: {
          id: true,
          title: true,
          slug: true,
          status: true,
          location: true,
          remote: true,
          salaryMin: true,
          salaryMax: true,
        },
        with: {
          company: {
            columns: { id: true, name: true, domain: true, logoUpdatedAt: true },
          },
        },
      },
      liveChallenge: { columns: { id: true, title: true, timeLimitMinutes: true } },
      events: { orderBy: [asc(sql`created_at`)] },
    },
    orderBy: [desc(applications.updatedAt)],
  });
  const attempts = await liveAttempts(liveIds(rows));
  return rows.map((row) => ({
    ...row,
    liveRound: liveRound(row.liveChallengeId, attempts),
  }));
}

export async function seekerApplicationsVersion(userId: string) {
  const [row] = await getDb()
    .select({ version: max(applications.updatedAt) })
    .from(applications)
    .where(eq(applications.userId, userId));
  return row?.version?.getTime() ?? 0;
}

export async function listJobApplicants(jobId: string, filters: ApplicantFilters) {
  const conditions = [eq(applications.jobId, jobId)];
  if (filters.min) conditions.push(gte(applications.skillScore, filters.min));
  if (filters.stage) conditions.push(eq(applications.status, filters.stage));

  const rows = await getDb().query.applications.findMany({
    where: and(...conditions),
    with: {
      user: {
        columns: { id: true, name: true, handle: true, email: true, emailVerified: true },
        with: {
          seekerProfile: {
            columns: applicantColumns,
          },
          skillScores: { columns: { id: true }, limit: 1 },
        },
      },
    },
    orderBy: [
      sql`${applications.skillScore} desc nulls last`,
      asc(applications.appliedAt),
    ],
  });

  const visible = rows.filter((row) => {
    const profile = row.user.seekerProfile;
    if (filters.level && profile?.experienceLevel !== filters.level) return false;
    if (filters.skill) {
      const wanted = filters.skill.toLowerCase();
      if (!profile?.skills.some((skill) => skill.toLowerCase() === wanted)) return false;
    }
    return true;
  });
  const attempts = await liveAttempts(liveIds(visible));
  return visible.map((row) => ({
    ...row,
    liveRound: liveRound(row.liveChallengeId, attempts),
  }));
}

export function countJobApplicantsQuery(jobId: string) {
  return getDb()
    .select({ total: count() })
    .from(applications)
    .where(eq(applications.jobId, jobId));
}

export async function countJobApplicants(jobId: string) {
  const [{ total }] = await countJobApplicantsQuery(jobId);
  return total;
}

export const getCompanyApplication = cache(async (id: string, companyId: string) => {
  const [row] = await getDb()
    .select({ application: applications, jobTitle: jobs.title, jobId: jobs.id })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .where(and(eq(applications.id, id), eq(jobs.companyId, companyId)))
    .limit(1);
  return row ?? null;
});

export type ResponseStats = {
  total: number;
  responseRate: number | null;
  slowResponder: boolean;
  completedHires: number;
};

export async function companyResponseStats(companyIds: string[]) {
  const stats = new Map<string, ResponseStats>();
  if (!companyIds.length) return stats;

  const staleBefore = new Date(Date.now() - windowMs);
  const rows = await getDb()
    .select({
      companyId: jobs.companyId,
      total: count(),
      responded: count(
        sql`case when ${applications.firstResponseAt} is not null and ${applications.firstResponseAt} - ${applications.appliedAt} <= interval '${sql.raw(String(recruiterResponseWindowDays))} days' then 1 end`,
      ),
      stale: count(
        sql`case when ${applications.status} = 'applied' and ${applications.appliedAt} < ${staleBefore} then 1 end`,
      ),
      hires: count(
        sql`case when ${applications.status} in ('offered', 'hired') then 1 end`,
      ),
    })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .where(and(inArray(jobs.companyId, companyIds), ne(jobs.status, "draft")))
    .groupBy(jobs.companyId);

  for (const row of rows) {
    stats.set(row.companyId, {
      total: row.total,
      responseRate: row.total >= 3 ? row.responded / row.total : null,
      slowResponder: row.stale > 0,
      completedHires: row.hires,
    });
  }
  return stats;
}

export async function staleApplicationsForNudge() {
  const cutoff = new Date(Date.now() - 5 * 86_400_000);
  return getDb()
    .select({
      applicationId: applications.id,
      appliedAt: applications.appliedAt,
      jobId: jobs.id,
      jobTitle: jobs.title,
      recruiterId: jobs.companyId,
    })
    .from(applications)
    .innerJoin(jobs, eq(applications.jobId, jobs.id))
    .where(
      and(
        eq(applications.status, "applied"),
        lt(applications.appliedAt, cutoff),
        sql`${applications.nudgedAt} is null`,
        eq(jobs.status, "open"),
      ),
    );
}
