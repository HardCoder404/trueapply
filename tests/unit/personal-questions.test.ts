import { describe, expect, it } from "vitest";

import { personalQuestions } from "@/features/coach/personal-questions";

describe("personalQuestions", () => {
  it("builds questions from the seeker's interview, weakest and best skill", () => {
    const out = personalQuestions({
      skills: [
        { skill: "TypeScript", score: 81 },
        { skill: "React", score: 0 },
      ],
      applications: [{ title: "Frontend Engineer", company: "Acme", stage: "interview" }],
    });
    expect(out.map((q) => q.label)).toEqual([
      "Prepare for Acme",
      "Raise React from 0",
      "Roles for TypeScript 81",
    ]);
    expect(out[1].question).toContain("score is 0");
  });

  it("falls back to first steps for a new seeker", () => {
    const out = personalQuestions({ skills: [], applications: [] });
    expect(out.map((q) => q.label)).toEqual([
      "Which challenge first",
      "Where to apply first",
    ]);
  });

  it("never offers more than four", () => {
    const out = personalQuestions({
      skills: [
        { skill: "Go", score: 90 },
        { skill: "SQL", score: 10 },
      ],
      applications: [
        { title: "A", company: "One", stage: "shortlisted" },
        { title: "B", company: "Two", stage: "applied" },
      ],
    });
    expect(out).toHaveLength(4);
  });
});
