import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ai/groq", () => ({ completeJson: vi.fn() }));

const { applyRubricRules, untouched } = await import("@/features/challenges/evaluator");

describe("untouched submissions", () => {
  const starter = "export function total(items) {\n  return 0;\n}\n";

  it("treats the starter code handed back, or nothing, as untouched", () => {
    expect(untouched(starter, starter)).toBe(true);
    expect(untouched("export function total(items){return 0;}", starter)).toBe(true);
    expect(untouched("   \n", null)).toBe(true);
  });

  it("counts any real change as work", () => {
    expect(untouched(starter.replace("return 0", "return items.length"), starter)).toBe(
      false,
    );
    expect(untouched("select 1;", null)).toBe(false);
  });
});

describe("rubric rules", () => {
  it("drops style points when no part of the task works", () => {
    expect(
      applyRubricRules({
        correctness: 0,
        quality: 5,
        edge_cases: 2,
        readability: 10,
        strengths: ["Clean structure"],
      }),
    ).toMatchObject({ quality: 0, edge_cases: 0, readability: 0, strengths: [] });
  });

  it("keeps them once something works", () => {
    expect(
      applyRubricRules({
        correctness: 8,
        quality: 5,
        edge_cases: 2,
        readability: 10,
        strengths: ["Clean structure"],
      }),
    ).toMatchObject({
      quality: 5,
      edge_cases: 2,
      readability: 10,
      strengths: ["Clean structure"],
    });
  });
});
