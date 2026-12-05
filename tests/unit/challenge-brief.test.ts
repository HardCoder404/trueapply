import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ getDb: () => ({}) }));

const { briefText, challengeBriefSchema, leaksAnswer } =
  await import("@/features/challenges/brief");
const { attemptDeadline, minutesLeft } = await import("@/features/challenges/expiry");

const brief = {
  context: "A checkout service stores payments and settlements in two Postgres tables.",
  task: "Write one query that lists payments older than three days with no matching settlement.",
  requirements: ["Return payment_id and amount", "Order by captured_at, oldest first"],
  examples: [{ input: { payments: [1] }, output: "payment_id = 1", explanation: null }],
  constraints: [],
  deliverable: "The SQL query and one line on the index you would add.",
};

describe("challenge brief", () => {
  it("lays out example data sent as JSON as text", () => {
    const parsed = challengeBriefSchema.parse(brief);
    expect(parsed.examples[0].input).toBe('{\n  "payments": [\n    1\n  ]\n}');
  });

  it("treats a missing explanation as none", () => {
    const example = { input: "a", output: "b" };
    const parsed = challengeBriefSchema.parse({ ...brief, examples: [example] });
    expect(parsed.examples[0].explanation).toBeNull();
  });

  it("gives the grader the whole brief, or the description without one", () => {
    const parsed = challengeBriefSchema.parse(brief);
    const text = briefText({ description: "old text", brief: parsed });
    expect(text).toContain("Order by captured_at");
    expect(text).toContain("payment_id = 1");
    expect(briefText({ description: "old text", brief: null })).toBe("old text");
  });
});

describe("attempt clock", () => {
  const startedAt = new Date("2026-12-05T10:00:00Z");

  it("ends the time limit after Start, whether or not the page is open", () => {
    expect(attemptDeadline({ startedAt }, { timeLimitMinutes: 30 })).toBe(
      Date.parse("2026-12-05T10:30:00Z"),
    );
  });

  it("counts whole minutes left and never goes below zero", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T10:20:30Z"));
    expect(minutesLeft({ startedAt }, { timeLimitMinutes: 30 })).toBe(10);
    vi.setSystemTime(new Date("2026-12-05T11:00:00Z"));
    expect(minutesLeft({ startedAt }, { timeLimitMinutes: 30 })).toBe(0);
    vi.useRealTimers();
  });
});

describe("leaksAnswer", () => {
  const withExample = (input: string, output: string) => ({
    context: "c",
    task: "t",
    requirements: [],
    examples: [{ input, output, explanation: null }],
    constraints: [],
    deliverable: "d",
  });

  it("flags a code example whose expected output is the rewritten program", () => {
    const fixed = "from airflow import DAG\nimport csv\n\ndef load(**kwargs):\n    pass";
    expect(leaksAnswer(withExample("the DAG above", fixed), "python")).toBe(true);
  });

  it("keeps a code example whose output is a result", () => {
    const result = "{ status: 200, body: { id: 'txn_1' } }";
    expect(leaksAnswer(withExample("capture('k1', 500)", result), "typescript")).toBe(
      false,
    );
  });

  it("flags a SQL example that carries a query", () => {
    const input = "create table t (id int);\ninsert into t values (1);\nselect * from t;";
    expect(leaksAnswer(withExample(input, "1"), "sql")).toBe(true);
  });
});
