import "server-only";

import { and, asc, count, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  applicationEvents,
  applications,
  challenges,
  coachMessages,
  cronRuns,
  invites,
  jobEmbeddings,
  jobs,
  seekerEmbeddings,
  skillScores,
  submissions,
  users,
} from "@/db/schema";
import { realityThresholds, type ApplicationStage } from "@/lib/constants";
import { isEmbedderLoaded } from "@/lib/ai/embeddings";
import { inrToLakhs } from "@/lib/format";

import {
  authorshipBands,
  average,
  lastWeeks,
  perWeek,
  scoreDistribution,
  stageCounts,
} from "./overview";

const hours = (from: Date, to: Date) => (to.getTime() - from.getTime()) / 36e5;
const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
const pct = (part: number, whole: number) =>
  whole ? Math.round((part / whole) * 100) : null;

const progressStages: ApplicationStage[] = [
  "applied",
  "reviewed",
  "shortlisted",
  "interview",
  "offered",
  "hired",
];
const stageIndex = (stage: ApplicationStage) => progressStages.indexOf(stage);

function openJobConditions() {
  return [eq(jobs.status, "open"), gt(jobs.deadline, new Date())];
}

// ---------- Seeker ----------

// Open roles asking for each of the seeker's verified skills, with the median
// of their salary bands. Built as a query so it can ride in a batch.
function skillDemandQuery(userId: string) {
  const db = getDb();
  const skill = sql<string>`lower(unnest(${jobs.skills}))`;
  const mid = sql<number>`(${jobs.salaryMin} + ${jobs.salaryMax}) / 2.0`;
  const verified = db
    .select({ skill: sql<string>`lower(${skillScores.skill})`.as("skill") })
    .from(skillScores)
    .where(eq(skillScores.userId, userId));
  return db
    .select({
      skill: sql<string>`s.skill`,
      openings: sql<number>`count(*)::int`,
      medianMid: sql<number>`percentile_cont(0.5) within group (order by s.mid)`,
    })
    .from(
      db
        .select({ skill: skill.as("skill"), mid: mid.as("mid") })
        .from(jobs)
        .where(and(...openJobConditions()))
        .as("s"),
    )
    .where(sql`s.skill in (${verified})`)
    .groupBy(sql`s.skill`)
    .orderBy(desc(sql`count(*)`));
}

export async function seekerInsights(userId: string) {
  const db = getDb();
  const ranked = db
    .select({
      userId: skillScores.userId,
      skill: skillScores.skill,
      score: skillScores.score,
      rank: sql<number>`percent_rank() over (partition by lower(${skillScores.skill}) order by ${skillScores.score})`.as(
        "rank",
      ),
      peers:
        sql<number>`count(*) over (partition by lower(${skillScores.skill}))::int`.as(
          "peers",
        ),
    })
    .from(skillScores)
    .as("ranked");

  const [apps, history, percentiles, demandRows] = await db.batch([
    db.query.applications.findMany({
      where: eq(applications.userId, userId),
      columns: { status: true, appliedAt: true, firstResponseAt: true },
    }),
    db
      .select({
        skill: challenges.skill,
        score: submissions.score,
        at: submissions.submittedAt,
      })
      .from(submissions)
      .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
      .where(
        and(
          eq(submissions.userId, userId),
          eq(submissions.status, "evaluated"),
          isNull(challenges.liveForUserId),
        ),
      )
      .orderBy(asc(submissions.submittedAt)),
    db.select().from(ranked).where(eq(ranked.userId, userId)).orderBy(desc(ranked.score)),
    skillDemandQuery(userId),
  ]);

  const responded = apps.filter((a) => a.firstResponseAt);
  const advanced = apps.filter((a) => stageIndex(a.status) >= stageIndex("shortlisted"));
  const offers = apps.filter((a) => a.status === "offered" || a.status === "hired");

  const series = new Map<string, Array<{ label: string; value: number }>>();
  for (const row of history) {
    if (row.score == null || !row.at) continue;
    const label = row.at.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    series.set(row.skill, [
      ...(series.get(row.skill) ?? []),
      { label, value: row.score },
    ]);
  }

  const demand = demandRows.map((row) => ({
    skill: row.skill,
    openings: row.openings,
    medianLakhs: Number(inrToLakhs(Number(row.medianMid)).toFixed(1)),
  }));

  return {
    applications: {
      total: apps.length,
      responded: responded.length,
      advanced: advanced.length,
      responseRate: pct(responded.length, apps.length),
      advanceRate: pct(advanced.length, apps.length),
      offers: offers.length,
      medianResponseHours: (() => {
        const values = responded
          .map((a) => hours(a.appliedAt, a.firstResponseAt!))
          .sort((a, b) => a - b);
        return values.length ? Math.round(values[Math.floor(values.length / 2)]) : null;
      })(),
    },
    history: [...series.entries()].map(([skill, points]) => ({ skill, points })),
    percentiles: percentiles.map((p) => ({
      skill: p.skill,
      score: p.score,
      topPercent: Math.max(1, 100 - Math.round(Number(p.rank) * 100)),
      peers: p.peers,
    })),
    demand,
  };
}

// ---------- Recruiter ----------

export async function recruiterAnalytics(companyId: string) {
  const db = getDb();
  const companyJobIds = db
    .select({ id: jobs.id })
    .from(jobs)
    .where(eq(jobs.companyId, companyId));

  const [companyJobs, apps, events, inviteRows, graded] = await db.batch([
    db.query.jobs.findMany({
      where: eq(jobs.companyId, companyId),
      columns: {
        id: true,
        title: true,
        status: true,
        realityScore: true,
        publishedAt: true,
      },
      orderBy: [desc(jobs.createdAt)],
    }),
    db.query.applications.findMany({
      where: inArray(applications.jobId, companyJobIds),
      columns: {
        id: true,
        jobId: true,
        status: true,
        skillScore: true,
        appliedAt: true,
        firstResponseAt: true,
      },
    }),
    db
      .select({
        applicationId: applicationEvents.applicationId,
        toStage: applicationEvents.toStage,
        createdAt: applicationEvents.createdAt,
      })
      .from(applicationEvents)
      .innerJoin(applications, eq(applicationEvents.applicationId, applications.id))
      .where(inArray(applications.jobId, companyJobIds)),
    db.query.invites.findMany({
      where: eq(invites.companyId, companyId),
      columns: { status: true, jobId: true },
    }),
    // Graded work on the company's own challenges. Live rounds are one
    // candidate's extra reading and stay out of the picture of the pool.
    db
      .select({
        score: submissions.score,
        authorship: submissions.authorship,
        submittedAt: submissions.submittedAt,
      })
      .from(submissions)
      .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
      .where(
        and(
          inArray(challenges.jobId, companyJobIds),
          eq(submissions.status, "evaluated"),
          isNull(challenges.liveForUserId),
        ),
      ),
  ]);
  const jobIds = companyJobs.map((j) => j.id);
  if (!jobIds.length) return null;

  const eventsByApp = new Map<string, typeof events>();
  for (const e of events)
    eventsByApp.set(e.applicationId, [...(eventsByApp.get(e.applicationId) ?? []), e]);
  const reached = (appId: string, stage: ApplicationStage) =>
    (eventsByApp.get(appId) ?? []).some(
      (e) => e.toStage !== "rejected" && stageIndex(e.toStage) >= stageIndex(stage),
    );
  const appsById = new Map(apps.map((a) => [a.id, a]));

  const funnel = progressStages.map((stage) => ({
    stage,
    count: apps.filter((a) => stage === "applied" || reached(a.id, stage)).length,
  }));
  const hireDays = [...eventsByApp.entries()]
    .map(([appId, list]) => {
      // Time to hire: from applying to accepting, which is when the company
      // marks the person hired.
      const hired = list.find((e) => e.toStage === "hired");
      const app = appsById.get(appId);
      return hired && app ? hours(app.appliedAt, hired.createdAt) / 24 : null;
    })
    .filter((d): d is number => d != null);
  const responded = apps.filter((a) => a.firstResponseAt);
  const quality = apps.map((a) => a.skillScore).filter((s): s is number => s != null);

  const perJob = companyJobs.map((job) => {
    const list = apps.filter((a) => a.jobId === job.id);
    const jobResponded = list.filter((a) => a.firstResponseAt);
    const scores = list.map((a) => a.skillScore).filter((s): s is number => s != null);
    return {
      ...job,
      applicants: list.length,
      waiting: list.filter((a) => a.status === "applied").length,
      interviews: list.filter((a) => reached(a.id, "interview")).length,
      offers: list.filter((a) => reached(a.id, "offered")).length,
      hires: list.filter((a) => a.status === "hired").length,
      rejected: list.filter((a) => a.status === "rejected").length,
      responseRate: pct(jobResponded.length, list.length),
      meanScore: mean(scores) == null ? null : Math.round(mean(scores)!),
      invites: inviteRows.filter((i) => i.jobId === job.id).length,
    };
  });

  const weeks = lastWeeks(8);
  const appliedPerWeek = perWeek(
    apps.map((a) => a.appliedAt),
    weeks,
  );
  const gradedPerWeek = perWeek(
    graded.map((g) => g.submittedAt),
    weeks,
  );
  const gradedScores = graded.map((g) => g.score).filter((s): s is number => s != null);

  return {
    totals: {
      roles: companyJobs.length,
      openRoles: companyJobs.filter((j) => j.status === "open").length,
      applicants: apps.length,
      waiting: apps.filter((a) => a.status === "applied").length,
      responseRate: pct(responded.length, apps.length),
      meanResponseHours: mean(
        responded.map((a) => hours(a.appliedAt, a.firstResponseAt!)),
      ),
      meanHireDays: mean(hireDays),
      offers: apps.filter((a) => reached(a.id, "offered")).length,
      hires: apps.filter((a) => a.status === "hired").length,
      // Offers accepted out of offers made and answered.
      offerAcceptance: pct(
        apps.filter((a) => a.status === "hired").length,
        apps.filter((a) => reached(a.id, "offered")).length,
      ),
      meanScore: mean(quality) == null ? null : Math.round(mean(quality)!),
      strongApplicants: quality.filter((s) => s >= 70).length,
    },
    funnel,
    stages: stageCounts(apps.map((a) => a.status)),
    weekly: weeks.map((week, index) => ({
      ...week,
      applications: appliedPerWeek[index],
      graded: gradedPerWeek[index],
    })),
    work: {
      graded: graded.length,
      meanScore: average(gradedScores),
      distribution: scoreDistribution(gradedScores),
      authorship: authorshipBands(
        graded.map((g) => g.authorship).filter((a): a is number => a != null),
      ),
    },
    invites: {
      sent: inviteRows.length,
      accepted: inviteRows.filter((i) => i.status === "accepted").length,
      declined: inviteRows.filter((i) => i.status === "declined").length,
    },
    perJob,
  };
}

// ---------- Admin ----------

export async function platformStats() {
  const db = getDb();
  const started = Date.now();
  const [
    usersByRole,
    jobsByStatus,
    [{ applications: applicationCount }],
    invitesByStatus,
    [{ graded }],
    [{ messages }],
    [{ jobVectors }],
    [{ seekerVectors }],
    reality,
    behaviour,
    runs,
  ] = await db.batch([
    db.select({ role: users.role, total: count() }).from(users).groupBy(users.role),
    db.select({ status: jobs.status, total: count() }).from(jobs).groupBy(jobs.status),
    db.select({ applications: count() }).from(applications),
    db
      .select({ status: invites.status, total: count() })
      .from(invites)
      .groupBy(invites.status),
    db
      .select({ graded: count() })
      .from(submissions)
      .where(eq(submissions.status, "evaluated")),
    db.select({ messages: count() }).from(coachMessages),
    db.select({ jobVectors: count() }).from(jobEmbeddings),
    db.select({ seekerVectors: count() }).from(seekerEmbeddings),
    db
      .select({
        verdict: sql<string>`case when ${jobs.realityScore} >= ${realityThresholds.verified} then 'verified' when ${jobs.realityScore} >= ${realityThresholds.likelyReal} then 'likely' when ${jobs.realityScore} is null then 'unscored' else 'suspicious' end`,
        total: count(),
      })
      .from(jobs)
      .groupBy(sql`1`),
    db
      .select({
        verdict: sql<string>`case when ${jobs.realityScore} >= ${realityThresholds.verified} then 'verified' when ${jobs.realityScore} >= ${realityThresholds.likelyReal} then 'likely' else 'suspicious' end`,
        applications: count(),
        responded: sql<number>`count(${applications.firstResponseAt})::int`,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(sql`${jobs.realityScore} is not null`)
      .groupBy(sql`1`),
    db
      .selectDistinctOn([cronRuns.name])
      .from(cronRuns)
      .orderBy(cronRuns.name, desc(cronRuns.ranAt)),
  ]);
  const dbLatencyMs = Date.now() - started;

  return {
    dbLatencyMs,
    users: Object.fromEntries(usersByRole.map((r) => [r.role, r.total])) as Record<
      string,
      number
    >,
    jobs: Object.fromEntries(jobsByStatus.map((r) => [r.status, r.total])) as Record<
      string,
      number
    >,
    applications: applicationCount,
    invites: Object.fromEntries(
      invitesByStatus.map((r) => [r.status, r.total]),
    ) as Record<string, number>,
    graded,
    coachMessages: messages,
    vectors: { jobs: jobVectors, seekers: seekerVectors },
    reality: Object.fromEntries(reality.map((r) => [r.verdict, r.total])) as Record<
      string,
      number
    >,
    behaviour: behaviour.map((b) => ({
      verdict: b.verdict,
      applications: b.applications,
      responseRate: pct(Number(b.responded), b.applications),
    })),
    cron: runs,
    env: {
      groq: Boolean(process.env.GROQ_API_KEY),
      resend: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
      cronSecret: Boolean(process.env.CRON_SECRET),
      modelCache: isEmbedderLoaded(),
    },
  };
}

export function isAdmin(email: string) {
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}

// The people a recruiter owes an answer, oldest first since they are closest
// to the seven-day pledge, and the offers still waiting on the candidate.
export async function reviewQueue(companyId: string) {
  const db = getDb();
  const row = {
    id: applications.id,
    jobId: jobs.id,
    jobTitle: jobs.title,
    name: users.name,
    handle: users.handle,
    skillScore: applications.skillScore,
    appliedAt: applications.appliedAt,
    stageChangedAt: applications.stageChangedAt,
  };
  const [waiting, offers] = await db.batch([
    db
      .select(row)
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(users, eq(applications.userId, users.id))
      .where(and(eq(jobs.companyId, companyId), eq(applications.status, "applied")))
      .orderBy(asc(applications.appliedAt))
      .limit(5),
    db
      .select(row)
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(users, eq(applications.userId, users.id))
      .where(and(eq(jobs.companyId, companyId), eq(applications.status, "offered")))
      .orderBy(asc(applications.stageChangedAt))
      .limit(5),
  ]);
  return { waiting, offers };
}
