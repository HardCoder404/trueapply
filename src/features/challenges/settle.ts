import { eq, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  challenges,
  jobs,
  skillScores,
  submissions,
  users,
  type Defense,
} from "@/db/schema";
import { liveDoneNotice, scoreNotice } from "@/features/notifications/messages";
import { notifyTeam, notifyUser } from "@/features/notifications/notify";
import { syncSeekerIndex } from "@/features/talent/index-seekers";
import { GroqUnavailableError } from "@/lib/ai/groq";
import type { ChallengeMode } from "@/lib/constants";

import {
  aiAllowedAuthorship,
  authorshipScore,
  defensePenalty,
  defenseStaleMs,
  flowScore,
  processScore,
  verifiedScore,
} from "./authorship";
import { revalidatePortfolio } from "./cache";
import { gradeDefense } from "./defense";

type ChallengeContext = {
  id: string;
  title: string;
  description: string;
  skill: string;
  language: string | null;
  mode: ChallengeMode;
  liveForUserId: string | null;
};

// The best score per skill wins, and it carries the track it was earned on.
export async function recordSkillScore(
  userId: string,
  skill: string,
  score: number,
  challengeId: string,
  mode: ChallengeMode,
) {
  await getDb()
    .insert(skillScores)
    .values({ userId, skill, score, challengeId, mode })
    .onConflictDoUpdate({
      target: [skillScores.userId, skillScores.skill],
      set: {
        score: sql`greatest(${skillScores.score}, excluded.score)`,
        challengeId: sql`case when excluded.score >= ${skillScores.score} then excluded.challenge_id else ${skillScores.challengeId} end`,
        mode: sql`case when excluded.score >= ${skillScores.score} then excluded.mode else ${skillScores.mode} end`,
        verifiedAt: sql`now()`,
      },
    });
  await syncSeekerIndex(userId);
  const owner = await getDb().query.users.findFirst({
    columns: { handle: true },
    where: eq(users.id, userId),
  });
  revalidatePortfolio(owner?.handle);
}

// Turns a graded submission into its verified score once the defence is
// settled (answered, skipped, expired or never asked), and records the skill.
export async function settleSubmission({
  submissionId,
  userId,
  challenge,
  codeScore,
  defense,
}: {
  submissionId: string;
  userId: string;
  challenge: ChallengeContext;
  codeScore: number;
  defense: Defense | null;
}) {
  const db = getDb();
  const row = await db.query.submissions.findFirst({
    where: eq(submissions.id, submissionId),
    columns: { integrity: true, proctoring: true, code: true, submittedAt: true },
    with: {
      snapshots: {
        columns: { chars: true, takenAt: true },
        orderBy: (snapshot, { asc }) => [asc(snapshot.takenAt)],
      },
    },
  });
  if (!row) return;

  const points = [...row.snapshots];
  if (row.code && row.submittedAt)
    points.push({ chars: row.code.length, takenAt: row.submittedAt });

  const round = defense ? (defense.score ?? 0) : null;
  const authorship =
    challenge.mode === "ai_allowed"
      ? aiAllowedAuthorship(round)
      : authorshipScore({
          process: processScore(row.integrity, row.proctoring),
          flow: flowScore(points),
          defense: round,
          endedEarly: row.proctoring?.endedForLeaving ?? false,
        });
  // A test ended for leaving ranks at zero; its code score stays visible.
  const score = row.proctoring?.endedForLeaving
    ? 0
    : verifiedScore(codeScore, authorship);

  await db
    .update(submissions)
    .set({ status: "evaluated", score, codeScore, authorship, defense })
    .where(eq(submissions.id, submissionId));
  // A live round is a separate reading for one company. It sits beside the
  // application and leaves the portfolio alone.
  if (!challenge.liveForUserId)
    await recordSkillScore(userId, challenge.skill, score, challenge.id, challenge.mode);

  await notifyUser(
    userId,
    scoreNotice({
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      score,
      live: Boolean(challenge.liveForUserId),
    }),
  );
  if (challenge.liveForUserId) await tellTeamLiveRoundIsDone(challenge.id, userId, score);
}

// The company that asked for a live round hears when it is scored.
async function tellTeamLiveRoundIsDone(
  challengeId: string,
  userId: string,
  score: number,
) {
  const db = getDb();
  const [row] = await db
    .select({ jobId: jobs.id, jobTitle: jobs.title, companyId: jobs.companyId })
    .from(challenges)
    .innerJoin(jobs, eq(challenges.jobId, jobs.id))
    .where(eq(challenges.id, challengeId))
    .limit(1);
  const seeker = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { name: true },
  });
  if (!row || !seeker) return;
  await notifyTeam(
    row.companyId,
    liveDoneNotice({
      seekerName: seeker.name,
      jobTitle: row.jobTitle,
      jobId: row.jobId,
      score,
    }),
  );
}

function skipped(defense: Defense): Defense {
  return {
    ...defense,
    questions: defense.questions.map((q) => ({ ...q, score: 0, note: "No answer." })),
    score: 0,
    summary: "The defence round was not answered.",
  };
}

// Grades the answers (one Groq call) and settles. Returns false when the
// grader was unavailable, leaving the answers saved for a retry.
export async function gradeDefenseAndSettle({
  submissionId,
  userId,
  challenge,
  codeScore,
  code,
  defense,
}: {
  submissionId: string;
  userId: string;
  challenge: ChallengeContext;
  codeScore: number;
  code: string;
  defense: Defense;
}) {
  let graded: Defense;
  if (!defense.questions.some((q) => q.answer)) {
    graded = skipped(defense);
  } else {
    try {
      const result = await gradeDefense({
        challenge,
        code,
        questions: defense.questions.map((q) => q.question),
        answers: defense.questions.map((q) => q.answer),
      });
      graded = {
        ...defense,
        questions: defense.questions.map((q, index) => ({
          ...q,
          score: result.answers[index].score,
          note: result.answers[index].note,
        })),
        score: Math.max(0, result.overall - defensePenalty(defense.integrity)),
        summary: result.summary,
      };
    } catch (error) {
      if (!(error instanceof GroqUnavailableError || error instanceof SyntaxError))
        throw error;
      return false;
    }
  }
  await settleSubmission({ submissionId, userId, challenge, codeScore, defense: graded });
  return true;
}

// Defences nobody came back to: answered but never graded (grader was down),
// never answered, or never given their questions. Called by the expiry cron.
export async function settleStaleDefenses(now = new Date()) {
  const db = getDb();
  const cutoff = new Date(now.getTime() - defenseStaleMs).toISOString();
  // The callback form: a column interpolated into sql`` inside a relational
  // query only renders with the query's own alias.
  const rows = await db.query.submissions.findMany({
    where: (submission, { and, eq, lt, sql }) =>
      and(
        eq(submission.status, "defending"),
        lt(sql`${submission.defense}->>'askedAt'`, cutoff),
      ),
    columns: { id: true, userId: true, codeScore: true, code: true, defense: true },
    with: { challenge: true },
    orderBy: (submission, { asc }) => [asc(submission.startedAt)],
    limit: 50,
  });

  let settled = 0;
  for (const row of rows) {
    if (!row.defense || row.codeScore == null) continue;
    const base = {
      submissionId: row.id,
      userId: row.userId,
      challenge: row.challenge,
      codeScore: row.codeScore,
    };
    if (row.defense.answeredAt) {
      const graded = await gradeDefenseAndSettle({
        ...base,
        code: row.code ?? "",
        defense: row.defense,
      });
      if (!graded) continue;
    } else if (row.defense.questions.length) {
      await settleSubmission({ ...base, defense: skipped(row.defense) });
    } else {
      // The questions never got written in a whole day. That is on us, so the
      // submission settles on the attempt alone instead of scoring a zero round.
      await settleSubmission({ ...base, defense: null });
    }
    settled += 1;
  }
  return settled;
}
