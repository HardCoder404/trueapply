import { psqlTable, textParsers, type Result } from "./psql";
import type { RunPhase, RunResult } from "./types";

// Where in the candidate's text Postgres says the error is.
function at(code: string, position: unknown) {
  const offset = Number(position);
  if (!offset) return "";
  const before = code.slice(0, offset - 1).split("\n");
  return ` (line ${before.length}, column ${before.at(-1)!.length + 1})`;
}

// Real Postgres compiled to WebAssembly, fresh for every run so one run
// never leaks into the next.
export async function runSql(
  code: string,
  setup: { sql: string; source: string } | null,
  { onPhase }: { onPhase?: RunPhase } = {},
): Promise<RunResult> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  onPhase?.("Starting Postgres…");
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite();
  try {
    if (setup) {
      try {
        await db.exec(setup.sql);
      } catch {
        // Sample data the writer got wrong should not block the run.
        setup = null;
      }
    }
    onPhase?.("Running…");
    let results: Result[];
    try {
      results = (await db.exec(code, { parsers: textParsers })) as Result[];
    } catch (error) {
      const failure = error as Error & { position?: unknown };
      return {
        status: "error",
        output: `ERROR: ${failure.message}${at(code, failure.position)}`,
        note: setup ? `Ran against ${setup.source}.` : undefined,
        ms: ms(),
      };
    }
    const shown = results
      .map((result) =>
        result.fields.length
          ? psqlTable(result)
          : result.affectedRows
            ? `${result.affectedRows} row${result.affectedRows === 1 ? "" : "s"} affected`
            : "",
      )
      .filter(Boolean);
    return {
      status: "finished",
      output: shown.join("\n\n"),
      note: setup ? `Ran against ${setup.source}.` : "Ran against an empty database.",
      ms: ms(),
    };
  } finally {
    await db.close();
  }
}
