import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { quotesCode } = await import("@/features/challenges/defense");

const code = `from airflow import DAG

def load_postgres(**kwargs):
    hook.run("INSERT INTO t VALUES (%s) ON CONFLICT (id) DO NOTHING")
`;

describe("quotesCode", () => {
  it("accepts quotes that are in the submission", () => {
    expect(quotesCode("Why does `load_postgres` take `**kwargs`?", code)).toBe(true);
  });

  it("reads ... in a quote as skipped text", () => {
    expect(quotesCode("Why `INSERT INTO t ... ON CONFLICT (id)` here?", code)).toBe(true);
  });

  it("rejects a quote the candidate never wrote", () => {
    expect(quotesCode("Why push `csv_path` to XCom?", code)).toBe(false);
  });

  it("accepts a question with no quotes", () => {
    expect(
      quotesCode("What happens when the run is retried after a failure?", code),
    ).toBe(true);
  });
});
