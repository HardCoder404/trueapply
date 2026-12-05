import type { IntegritySignals, Proctoring } from "@/db/schema";

export const defenseQuestionCount = 3;
export const defenseMinutesPerQuestion = 2;
export const defenseGraceMs = 60_000;

// Defences left open this long are settled by the expiry cron.
export const defenseStaleMs = 24 * 60 * 60_000;

// When the visible timer runs out.
export function defenseEndsAt(askedAt: string | Date, questions: number) {
  return new Date(askedAt).getTime() + questions * defenseMinutesPerQuestion * 60_000;
}

// The last moment answers are accepted: the timer plus a minute for the
// request to land.
export function defenseDeadline(askedAt: string | Date, questions: number) {
  return defenseEndsAt(askedAt, questions) + defenseGraceMs;
}

// A round still waiting for its questions has no clock running.
export function defenseExpired(defense: { askedAt: string; questions: unknown[] }) {
  if (!defense.questions.length) return false;
  return Date.now() > defenseDeadline(defense.askedAt, defense.questions.length);
}

// Leaving the tab during a six-minute explain-your-code round usually means
// asking something else to explain it. Pasting is blocked, so attempts count
// the same way.
export function defensePenalty(integrity: IntegritySignals | null): number {
  if (!integrity) return 0;
  return Math.min(40, integrity.tabSwitches * 10 + integrity.pasteAttempts * 10);
}

// 0-100 from the attempt signals. Pasting costs the most; leaving the tab a
// couple of times is normal (docs, a glance at the brief) and free. A
// proctored test is different: the candidate agreed to stay, so every warning
// costs, and a test that ended for leaving carries no trust at all.
export function processScore(
  integrity: IntegritySignals | null,
  proctoring?: Proctoring | null,
): number {
  if (proctoring?.endedForLeaving) return 0;
  const warningPenalty = (proctoring?.strikes ?? 0) * 25;
  if (!integrity) return Math.max(0, 70 - warningPenalty);
  const pastePenalty = Math.min(45, integrity.pasteAttempts * 15);
  const tabPenalty = proctoring
    ? 0
    : Math.min(30, Math.max(0, integrity.tabSwitches - 2) * 8);
  return Math.max(0, 100 - pastePenalty - tabPenalty - warningPenalty);
}

export type SnapshotPoint = { chars: number; takenAt: Date };

// 0-100 from how the code grew between snapshots, or null when the attempt
// was too short or too small to say anything. A person's code arrives over
// many intervals; text that lands in one interval looks like it came from
// somewhere else, whatever the paste counter says.
export function flowScore(points: SnapshotPoint[]): number | null {
  if (points.length < 3) return null;
  let largest = 0;
  let total = 0;
  for (let index = 1; index < points.length; index++) {
    const added = Math.max(0, points[index].chars - points[index - 1].chars);
    total += added;
    largest = Math.max(largest, added);
  }
  if (total < 200) return null;

  const share = largest / total;
  const shareScore =
    share <= 0.3 ? 100 : share >= 0.8 ? 20 : Math.round(100 - ((share - 0.3) / 0.5) * 80);
  // Sustained typing is a few hundred characters a half minute. Far more than
  // that in one interval is text arriving, not typing.
  const burst = largest > 900 ? Math.min(1, (largest - 900) / 900) : 0;
  return Math.round(Math.min(shareScore, 100 - burst * 80));
}

export type AuthorshipInputs = {
  process: number;
  flow: number | null;
  // null when the defence never ran (the question writer was unavailable),
  // which is not the candidate's fault; a skipped defence is 0, not null.
  defense: number | null;
  // A proctored test that ended because the candidate kept leaving.
  endedEarly?: boolean;
};

// How sure the platform is that the candidate wrote and understands the code:
// 40% how the attempt went, 60% how well they defended it.
export function authorshipScore({
  process,
  flow,
  defense,
  endedEarly,
}: AuthorshipInputs): number {
  // Nothing said afterwards restores trust in an attempt that was ended.
  if (endedEarly) return 0;
  const attempt = flow === null ? process : Math.round((process + flow) / 2);
  if (defense === null) return attempt;
  return Math.round(0.4 * attempt + 0.6 * defense);
}

// On the AI-allowed track pasting and leaving the tab are part of the job, so
// only the explain-your-code round says anything about understanding. With no
// round at all there is no evidence either way.
export function aiAllowedAuthorship(defense: number | null): number {
  return defense ?? 70;
}

// The score that ranks: the full code score for a convincing attempt (85+),
// sliding down to 30% of it for an attempt with no authorship signal at all.
export function verifiedScore(codeScore: number, authorship: number): number {
  return Math.round(codeScore * (0.3 + 0.7 * Math.min(1, authorship / 85)));
}
