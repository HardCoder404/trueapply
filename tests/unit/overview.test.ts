import { describe, expect, it } from "vitest";

import { niceMax, share } from "@/components/charts/scale";
import {
  attemptOutcomes,
  authorshipBands,
  average,
  lastWeeks,
  perWeek,
  scoreDistribution,
  stageCounts,
  standingLabel,
} from "@/features/analytics/overview";

const day = 86_400_000;
const now = new Date("2026-11-27T12:00:00.000Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * day);

describe("average", () => {
  it("rounds, and has no answer for an empty list", () => {
    expect(average([94, 68, 65, 45, 9, 8])).toBe(48);
    expect(average([])).toBeNull();
  });
});

describe("stageCounts", () => {
  it("lists every stage in pipeline order, zeros included", () => {
    const counts = stageCounts(["interview", "interview", "applied"]);
    expect(counts.map((entry) => entry.stage)).toEqual([
      "applied",
      "reviewed",
      "shortlisted",
      "interview",
      "offered",
      "hired",
      "rejected",
    ]);
    expect(counts.map((entry) => entry.count)).toEqual([1, 0, 0, 2, 0, 0, 0]);
  });

  it("is all zeros for an account with no applications", () => {
    expect(stageCounts([]).every((entry) => entry.count === 0)).toBe(true);
  });
});

describe("lastWeeks and perWeek", () => {
  const weeks = lastWeeks(8, now);

  it("makes eight back-to-back windows that end now", () => {
    expect(weeks).toHaveLength(8);
    expect(weeks[0].from.getTime()).toBe(now.getTime() - 56 * day);
    expect(weeks[7].from.getTime()).toBe(now.getTime() - 7 * day);
  });

  it("puts each date in exactly one window", () => {
    const counts = perWeek([daysAgo(0), daysAgo(1), daysAgo(8), daysAgo(55)], weeks);
    expect(counts).toEqual([1, 0, 0, 0, 0, 0, 1, 2]);
  });

  it("puts a date on a boundary in the earlier window only", () => {
    expect(perWeek([daysAgo(7)], weeks)).toEqual([0, 0, 0, 0, 0, 0, 1, 0]);
  });

  it("leaves out missing dates and anything older than the range", () => {
    expect(perWeek([null, daysAgo(57)], weeks)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe("standingLabel", () => {
  it("shows a percentile only from five verified people up", () => {
    expect(standingLabel(undefined)).toBe("first one verified");
    expect(standingLabel({ topPercent: 100, peers: 1 })).toBe("first one verified");
    expect(standingLabel({ topPercent: 1, peers: 2 })).toBe("2 people verified");
    expect(standingLabel({ topPercent: 50, peers: 4 })).toBe("4 people verified");
    expect(standingLabel({ topPercent: 20, peers: 5 })).toBe("top 20%");
  });
});

describe("scoreDistribution", () => {
  it("puts the band edges in the higher band", () => {
    const bands = scoreDistribution([0, 39, 40, 59, 60, 79, 80, 100]);
    expect(bands.map((band) => band.value)).toEqual([2, 2, 2, 2]);
  });

  it("keeps all four bands when nothing is graded", () => {
    expect(scoreDistribution([]).map((band) => band.value)).toEqual([0, 0, 0, 0]);
  });
});

describe("authorshipBands", () => {
  it("splits at 50 and 85", () => {
    const bands = authorshipBands([15, 49, 50, 84, 85, 100]);
    expect(bands.map((band) => band.value)).toEqual([2, 2, 2]);
  });
});

describe("attemptOutcomes", () => {
  it("groups statuses into four outcomes", () => {
    const outcomes = attemptOutcomes([
      "started",
      "submitted",
      "defending",
      "evaluated",
      "evaluated",
      "failed",
    ]);
    expect(outcomes.map((outcome) => [outcome.label, outcome.value])).toEqual([
      ["In progress", 2],
      ["Explaining", 1],
      ["Scored", 2],
      ["Grading failed", 1],
    ]);
  });
});

describe("chart scale", () => {
  it("picks an axis top whose half is a round number", () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(1)).toBe(2);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(11)).toBe(20);
    expect(niceMax(101)).toBe(200);
    expect(niceMax(950)).toBe(1000);
  });

  it("gives a share of nothing as zero", () => {
    expect(share(1, 3)).toBe(33);
    expect(share(2, 0)).toBe(0);
  });
});
