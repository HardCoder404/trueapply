import type { submissions } from "@/db/schema";
import { applicationStages, type ApplicationStage } from "@/lib/constants";
import { formatDay } from "@/lib/format";

type SubmissionStatus = (typeof submissions.$inferSelect)["status"];

const weekMs = 7 * 86_400_000;

export const average = (values: number[]) =>
  values.length
    ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
    : null;

// Stage colours shared by every chart: one hue that deepens as an application
// moves forward, and grey for the one stage that is not progress.
export const stageColors: Record<ApplicationStage, string> = {
  applied: "var(--chart-step-1)",
  reviewed: "var(--chart-step-2)",
  shortlisted: "var(--chart-step-3)",
  interview: "var(--chart-step-4)",
  offered: "var(--chart-step-5)",
  // Green is kept for the one outcome worth celebrating.
  hired: "var(--chart-3)",
  rejected: "var(--chart-muted)",
};

export function stageCounts(stages: ApplicationStage[]) {
  return applicationStages.map((stage) => ({
    stage,
    count: stages.filter((current) => current === stage).length,
  }));
}

// The last seven-day windows up to now, oldest first, each named by the day
// it ends so the last one reads as today.
export function lastWeeks(weeks = 8, now = new Date()) {
  const end = now.getTime();
  return Array.from({ length: weeks }, (_, index) => {
    const from = new Date(end - (weeks - index) * weekMs);
    const to = new Date(from.getTime() + weekMs);
    return {
      from,
      label: formatDay(to),
      range: `${formatDay(from)} to ${formatDay(to)}`,
    };
  });
}

// A rank only means something in a crowd. Below five people it is a head count.
export function standingLabel(rank: { topPercent: number; peers: number } | undefined) {
  if (!rank || rank.peers <= 1) return "first one verified";
  return rank.peers < 5 ? `${rank.peers} people verified` : `top ${rank.topPercent}%`;
}

// How many of the dates fall in each of those windows.
export function perWeek(dates: Array<Date | null>, windows: Array<{ from: Date }>) {
  return windows.map(({ from }) => {
    const start = from.getTime();
    return dates.filter((date) => {
      const at = date?.getTime();
      return at != null && at > start && at <= start + weekMs;
    }).length;
  });
}

const scoreBands = [
  { label: "0–39", hint: "scored under 40", from: 0 },
  { label: "40–59", hint: "scored 40 to 59", from: 40 },
  { label: "60–79", hint: "scored 60 to 79", from: 60 },
  { label: "80–100", hint: "scored 80 or more", from: 80 },
];

export function scoreDistribution(scores: number[]) {
  return scoreBands.map((band, index) => {
    const next = scoreBands[index + 1]?.from ?? 101;
    return {
      label: band.label,
      hint: band.hint,
      value: scores.filter((score) => score >= band.from && score < next).length,
    };
  });
}

// 85 is where a verified score stops being scaled down, and under 50 it loses
// a third or more. Deeper colour means more confidence.
export function authorshipBands(values: number[]) {
  return [
    {
      label: "Under 50",
      value: values.filter((value) => value < 50).length,
      color: "var(--chart-step-1)",
    },
    {
      label: "50 to 84",
      value: values.filter((value) => value >= 50 && value < 85).length,
      color: "var(--chart-step-3)",
    },
    {
      label: "85 or more",
      value: values.filter((value) => value >= 85).length,
      color: "var(--chart-step-5)",
    },
  ];
}

// Where a seeker's attempts stand: on their way to a score, scored, or closed
// without one.
export function attemptOutcomes(statuses: SubmissionStatus[]) {
  const count = (...wanted: SubmissionStatus[]) =>
    statuses.filter((status) => wanted.includes(status)).length;
  return [
    {
      label: "In progress",
      value: count("started", "submitted"),
      color: "var(--chart-step-1)",
    },
    { label: "Explaining", value: count("defending"), color: "var(--chart-step-3)" },
    { label: "Scored", value: count("evaluated"), color: "var(--chart-step-5)" },
    { label: "Grading failed", value: count("failed"), color: "var(--chart-muted)" },
  ];
}
