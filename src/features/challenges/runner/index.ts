import { runJavascript } from "./javascript";
import { runPython } from "./python";
import { runSql } from "./sql";
import type { RunPhase, RunResult } from "./types";

export type { RunResult } from "./types";

export const runnable = (language: string | null) =>
  language === "javascript" ||
  language === "typescript" ||
  language === "python" ||
  language === "sql";

export function runCode(
  language: string,
  code: string,
  options: { sqlSetup: { sql: string; source: string } | null; onPhase?: RunPhase },
): Promise<RunResult> {
  if (language === "python") return runPython(code, { onPhase: options.onPhase });
  if (language === "sql")
    return runSql(code, options.sqlSetup, { onPhase: options.onPhase });
  return runJavascript(code, { typescript: language === "typescript" });
}

// What the grader sees of the last run: the outcome and the output.
export function runTranscript(result: RunResult) {
  return [`[${result.status}${result.note ? `: ${result.note}` : ""}]`, result.output]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}
