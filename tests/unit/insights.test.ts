import { describe, expect, it } from "vitest";

import { bandOf, funnel, skillInsights } from "@/features/analytics/insights";

const at = (...values: number[]) =>
  values.map((value, index) => ({ label: `${index + 1} Dec`, value }));

const data = skillInsights({
  percentiles: [
    { skill: "React", score: 94, topPercent: 10, peers: 8 },
    { skill: "TypeScript", score: 81, topPercent: 30, peers: 3 },
    { skill: "Python", score: 20, topPercent: 90, peers: 3 },
    { skill: "Redis", score: 0, topPercent: 100, peers: 1 },
    { skill: "SQL", score: 45, topPercent: 50, peers: 2 },
  ],
  history: [
    { skill: "React", points: at(70, 94) },
    { skill: "Python", points: at(30, 20) },
    { skill: "SQL", points: at(45) },
  ],
  demand: [
    { skill: "react", openings: 6, medianLakhs: 18 },
    { skill: "python", openings: 5, medianLakhs: 12 },
    { skill: "sql", openings: 5, medianLakhs: 20 },
    { skill: "typescript", openings: 1, medianLakhs: 25 },
  ],
});

describe("skill insights", () => {
  it("bands scores at 80, 60 and 40", () => {
    expect([95, 80, 79, 60, 59, 40, 39, 0].map(bandOf)).toEqual([
      "strong",
      "strong",
      "solid",
      "solid",
      "developing",
      "developing",
      "retake",
      "retake",
    ]);
  });

  it("matches attempts and demand by name, whatever the case", () => {
    const react = data.skills.find((s) => s.skill === "React")!;
    expect(react).toMatchObject({ openings: 6, medianLakhs: 18, change: 24 });
    expect(data.skills.find((s) => s.skill === "Redis")).toMatchObject({
      openings: 0,
      medianLakhs: null,
      change: null,
    });
  });

  it("sorts skills into the four boxes", () => {
    const names = (list: Array<{ skill: string }>) => list.map((s) => s.skill);
    expect(names(data.board.lead)).toEqual(["React"]);
    expect(names(data.board.strength)).toEqual(["TypeScript"]);
    expect(names(data.board.fix)).toEqual(["Python", "SQL"]);
    expect(names(data.board.later)).toEqual(["Redis"]);
  });

  it("puts the most asked-for unproven skill first, then the better paid", () => {
    expect(data.fixFirst.map((s) => s.skill)).toEqual(["SQL", "Python"]);
  });

  it("counts what is ready and what improved", () => {
    expect(data).toMatchObject({ ready: 2, attempts: 5, improved: 1 });
    expect(data.bandCounts).toEqual({ strong: 2, solid: 0, developing: 1, retake: 2 });
  });
});

describe("funnel", () => {
  it("gives each step its share of the step before", () => {
    expect(
      funnel({ total: 4, responded: 2, advanced: 1, offers: 0 }).map((s) => s.ofPrevious),
    ).toEqual([null, 50, 50, 0]);
    expect(funnel({ total: 0, responded: 0, advanced: 0, offers: 0 })[1].ofPrevious).toBe(
      null,
    );
  });
});
