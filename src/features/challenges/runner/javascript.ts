import type { RunResult } from "./types";

// Runs in a throwaway worker. Imports become require calls; anything outside
// the browser (express, pg, Playwright) stops the run with a clear reason
// rather than a stack trace.
const runnerSource = `
  const lines = [];
  // Values printed the way Node prints them: [ 2, 4, 6 ], { total: 12 }.
  const inspect = (value, depth = 0, seen = new Set()) => {
    if (typeof value === "string") return depth ? "'" + value + "'" : value;
    if (typeof value === "function") return "[Function: " + (value.name || "anonymous") + "]";
    if (typeof value === "bigint") return value + "n";
    if (value === null || typeof value !== "object") return String(value);
    if (seen.has(value)) return "[Circular]";
    if (value instanceof Error) return value.name + ": " + value.message;
    if (value instanceof Date) return value.toISOString();
    if (depth > 3) return Array.isArray(value) ? "[Array]" : "[Object]";
    seen.add(value);
    const inner = (v) => inspect(v, depth + 1, seen);
    let parts, open, close;
    if (Array.isArray(value)) { parts = value.map(inner); open = "["; close = "]"; }
    else if (value instanceof Map) { parts = [...value].map(([k, v]) => inner(k) + " => " + inner(v)); open = "Map(" + value.size + ") {"; close = "}"; }
    else if (value instanceof Set) { parts = [...value].map(inner); open = "Set(" + value.size + ") {"; close = "}"; }
    else {
      parts = Object.keys(value).map((k) => (/^[A-Za-z_$][\\w$]*$/.test(k) ? k : "'" + k + "'") + ": " + inner(value[k]));
      const name = value.constructor && value.constructor.name !== "Object" ? value.constructor.name + " " : "";
      open = name + "{"; close = "}";
    }
    seen.delete(value);
    if (!parts.length) return open + close;
    const flat = open + " " + parts.join(", ") + " " + close;
    if (flat.length <= 72 && !flat.includes("\\n")) return flat;
    const pad = "  ".repeat(depth + 1);
    return open + "\\n" + parts.map((part) => pad + part).join(",\\n") + "\\n" + "  ".repeat(depth) + close;
  };
  const show = (value) => inspect(value);
  const push = (level) => (...args) => lines.push((level ? level + ": " : "") + args.map(show).join(" "));
  console.log = push(""); console.info = push(""); console.debug = push("");
  console.warn = push("warn"); console.error = push("error");
  console.table = (rows) => lines.push(show(rows));
  class Missing extends Error {}
  const require = (name) => { throw new Missing(name); };
  const AsyncFunction = (async () => {}).constructor;
  self.onmessage = async (event) => {
    const module = { exports: {} };
    let status = "finished", missing = null;
    try {
      const result = await new AsyncFunction("module", "exports", "require", event.data)(module, module.exports, require);
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (result !== undefined) lines.push("← " + show(result));
    } catch (error) {
      if (error instanceof Missing) { status = "checked"; missing = error.message; }
      else { status = "error"; lines.push((error && error.name ? error.name : "Error") + ": " + (error && error.message ? error.message : String(error))); }
    }
    self.postMessage({ status, missing, output: lines.join("\\n") });
  };
`;

async function compile(code: string, typescript: boolean) {
  const { transform } = await import("sucrase");
  return transform(code, {
    transforms: typescript ? ["typescript", "jsx", "imports"] : ["jsx", "imports"],
    production: true,
    filePath: typescript ? "solution.tsx" : "solution.jsx",
  }).code;
}

export async function runJavascript(
  code: string,
  { typescript = false, timeoutMs = 5000 } = {},
): Promise<RunResult> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);

  let compiled: string;
  try {
    compiled = await compile(code, typescript);
  } catch (error) {
    // Sucrase reports "Unexpected token (3:14)"; that is line 3, column 14.
    return {
      status: "error",
      output: `SyntaxError: ${(error as Error).message}`,
      ms: ms(),
    };
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(
      new Blob([runnerSource], { type: "text/javascript" }),
    );
    const worker = new Worker(url);
    const finish = (result: Omit<RunResult, "ms">) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ ...result, ms: ms() });
    };
    const timer = setTimeout(
      () =>
        finish({
          status: "timeout",
          output: "",
          note: `Stopped after ${timeoutMs / 1000}s. Look for a loop that never ends.`,
        }),
      timeoutMs,
    );
    worker.onmessage = ({ data }) =>
      finish(
        data.status === "checked"
          ? {
              status: "checked",
              output: data.output,
              note: `Compiles. It imports "${data.missing}", which cannot run in the browser, so it was checked but not run.`,
            }
          : { status: data.status, output: data.output },
      );
    worker.onerror = (event) => finish({ status: "error", output: event.message });
    worker.postMessage(compiled);
  });
}
