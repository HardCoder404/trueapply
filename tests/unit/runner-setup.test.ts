import { describe, expect, it } from "vitest";

import { leaksAnswer, safeBrief } from "@/features/challenges/brief";
import { sqlSetup } from "@/features/challenges/runner/sql-setup";

const brief = (inputs: string[]) => ({
  context: "",
  task: "",
  requirements: [],
  examples: inputs.map((input) => ({ input, output: "x", explanation: null })),
  constraints: [],
  deliverable: "",
});

describe("SQL runner setup", () => {
  it("uses sample data an example spells out in SQL", () => {
    const setup = sqlSetup({
      starterCode: "-- payments(id, amount)",
      brief: brief(["a plain sentence", "create temp table payments(id int);"]),
    });
    expect(setup).toEqual({
      sql: "create temp table payments(id int);",
      source: "the sample data in Example 2",
    });
  });

  it("otherwise creates the starter tables empty, typed from their names", () => {
    const setup = sqlSetup({
      starterCode:
        "-- payments(id, amount, captured_at)\n-- settlements(payment_id, note)\nselect 1;",
      brief: null,
    });
    expect(setup?.sql).toBe(
      "create table payments (id bigint, amount numeric, captured_at timestamptz);\n" +
        "create table settlements (payment_id bigint, note text);",
    );
    expect(setup?.source).toContain("payments, settlements");
  });

  it("has nothing to set up without tables", () => {
    expect(sqlSetup({ starterCode: "select 1;", brief: null })).toBeNull();
  });
});

describe("answers in examples", () => {
  const data = "create table t(id int);\ninsert into t values (1);";
  const answer = `${data}\nselect id from t where id > 0;`;

  it("flags a SQL example that carries a query", () => {
    expect(leaksAnswer(brief([data]), "sql")).toBe(false);
    expect(leaksAnswer(brief([answer]), "sql")).toBe(true);
    expect(leaksAnswer(brief(["insert into t select 1;"]), "sql")).toBe(false);
  });

  it("drops only the examples that give it away", () => {
    expect(safeBrief(brief([data, answer]), "sql").examples).toHaveLength(1);
    expect(safeBrief(brief([answer]), "python").examples).toHaveLength(1);
  });
});
