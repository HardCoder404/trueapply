import { afterEach, describe, expect, it, vi } from "vitest";

import {
  aiAllowedAuthorship,
  authorshipScore,
  defenseDeadline,
  defenseEndsAt,
  defenseExpired,
  defensePenalty,
  flowScore,
  processScore,
  verifiedScore,
} from "@/features/challenges/authorship";

const signals = (pasteAttempts: number, tabSwitches: number) => ({
  pasteAttempts,
  tabSwitches,
  activeSeconds: 600,
});

const minute = 60_000;
// Snapshots thirty seconds apart with the given editor sizes.
const snapshots = (...chars: number[]) =>
  chars.map((size, index) => ({
    chars: size,
    takenAt: new Date(Date.UTC(2026, 10, 1, 10, 0, index * 30)),
  }));

describe("processScore", () => {
  it("is neutral when the attempt left no signals", () => {
    expect(processScore(null)).toBe(70);
  });

  it("forgives two tab switches and nothing else", () => {
    expect(processScore(signals(0, 0))).toBe(100);
    expect(processScore(signals(0, 2))).toBe(100);
    expect(processScore(signals(0, 3))).toBe(92);
  });

  it("charges 15 per paste attempt, capped at 45", () => {
    expect(processScore(signals(1, 0))).toBe(85);
    expect(processScore(signals(3, 0))).toBe(55);
    expect(processScore(signals(9, 0))).toBe(55);
  });

  it("caps the tab penalty at 30 and never goes below the two caps combined", () => {
    expect(processScore(signals(0, 40))).toBe(70);
    expect(processScore(signals(9, 40))).toBe(25);
  });
});

describe("flowScore", () => {
  it("says nothing about attempts that are too short or too small", () => {
    expect(flowScore(snapshots(0, 400))).toBeNull();
    expect(flowScore(snapshots(0, 50, 100, 150))).toBeNull();
  });

  it("gives full marks to code that arrives evenly", () => {
    expect(flowScore(snapshots(0, 100, 200, 300, 400, 500))).toBe(100);
  });

  it("drops to 20 when most of the code lands in one interval", () => {
    expect(flowScore(snapshots(0, 20, 40, 840))).toBe(20);
  });

  it("slides between the two for a middling jump", () => {
    // 300 of 600 characters in one interval: a share of 0.5.
    expect(flowScore(snapshots(0, 100, 200, 500, 600))).toBe(68);
  });

  it("ignores deletions instead of counting them as growth", () => {
    expect(flowScore(snapshots(500, 300, 400, 500, 600, 700))).toBe(100);
  });

  it("caps an even attempt that still has an impossible burst", () => {
    // Four intervals of 1800 characters each: an even share, far too fast.
    expect(flowScore(snapshots(0, 1800, 3600, 5400, 7200))).toBe(20);
  });
});

describe("authorshipScore", () => {
  it("weighs the attempt 40% and the round 60%", () => {
    expect(authorshipScore({ process: 100, flow: 100, defense: 50 })).toBe(70);
    expect(authorshipScore({ process: 100, flow: 50, defense: 0 })).toBe(30);
  });

  it("uses the process alone when there is no flow reading", () => {
    expect(authorshipScore({ process: 80, flow: null, defense: 100 })).toBe(92);
  });

  it("falls back to the attempt when the round never ran", () => {
    expect(authorshipScore({ process: 90, flow: 70, defense: null })).toBe(80);
  });
});

describe("aiAllowedAuthorship", () => {
  it("is the round score, or neutral without a round", () => {
    expect(aiAllowedAuthorship(15)).toBe(15);
    expect(aiAllowedAuthorship(0)).toBe(0);
    expect(aiAllowedAuthorship(null)).toBe(70);
  });
});

describe("verifiedScore", () => {
  it("keeps the whole code score from 85 authorship up", () => {
    expect(verifiedScore(90, 85)).toBe(90);
    expect(verifiedScore(90, 100)).toBe(90);
  });

  it("keeps 30% of it with no authorship at all", () => {
    expect(verifiedScore(90, 0)).toBe(27);
  });

  it("matches the scores recorded in the Phase 9 live runs", () => {
    expect(verifiedScore(88, 53)).toBe(65);
    expect(verifiedScore(91, 24)).toBe(45);
    expect(verifiedScore(20, 15)).toBe(8);
  });

  it("means a pasted 95 no longer beats an honest 80", () => {
    expect(verifiedScore(95, 30)).toBeLessThan(verifiedScore(80, 85));
  });
});

describe("defensePenalty", () => {
  it("takes 10 per tab switch or paste attempt, capped at 40", () => {
    expect(defensePenalty(null)).toBe(0);
    expect(defensePenalty(signals(1, 2))).toBe(30);
    expect(defensePenalty(signals(4, 4))).toBe(40);
  });
});

describe("the round's clock", () => {
  afterEach(() => vi.useRealTimers());

  const askedAt = "2026-11-26T10:00:00.000Z";
  const asked = new Date(askedAt).getTime();

  it("gives two minutes a question and a minute of grace", () => {
    expect(defenseEndsAt(askedAt, 3)).toBe(asked + 6 * minute);
    expect(defenseDeadline(askedAt, 3)).toBe(asked + 7 * minute);
  });

  it("expires only after the grace minute", () => {
    vi.useFakeTimers();
    const round = { askedAt, questions: ["a", "b", "c"] };
    vi.setSystemTime(asked + 6.5 * minute);
    expect(defenseExpired(round)).toBe(false);
    vi.setSystemTime(asked + 7 * minute + 1);
    expect(defenseExpired(round)).toBe(true);
  });

  it("never expires a round that is still waiting for its questions", () => {
    vi.useFakeTimers();
    vi.setSystemTime(asked + 48 * 60 * minute);
    expect(defenseExpired({ askedAt, questions: [] })).toBe(false);
  });
});

describe("proctored attempts", () => {
  const proctoring = (strikes: number, endedForLeaving = false) => ({
    strikes,
    events: [],
    endedForLeaving,
  });

  it("charges every warning, and ignores the free tab allowance", () => {
    expect(processScore(signals(0, 2), proctoring(0))).toBe(100);
    expect(processScore(signals(0, 2), proctoring(1))).toBe(75);
    expect(processScore(signals(0, 2), proctoring(2))).toBe(50);
  });

  it("gives an ended test no trust, whatever the explain round says", () => {
    expect(processScore(signals(0, 0), proctoring(3, true))).toBe(0);
    expect(
      authorshipScore({ process: 0, flow: null, defense: 100, endedEarly: true }),
    ).toBe(0);
  });
});
