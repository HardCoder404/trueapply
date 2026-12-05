import type { RunPhase, RunResult } from "./types";

const pyodideUrl = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/";

// Real CPython compiled to WebAssembly, kept warm in one worker so only the
// first run pays for the download.
const workerSource = `
  importScripts("${pyodideUrl}pyodide.js");
  const ready = loadPyodide({ indexURL: "${pyodideUrl}" });
  ready.then(() => self.postMessage({ type: "ready" }), (error) => self.postMessage({ type: "failed", message: String(error) }));

  self.onmessage = async ({ data: code }) => {
    const pyodide = await ready;
    const lines = [];
    pyodide.setStdout({ batched: (text) => lines.push(text) });
    pyodide.setStderr({ batched: (text) => lines.push(text) });
    try { await pyodide.loadPackagesFromImports(code); } catch {}
    const scope = pyodide.globals.get("dict")();
    try {
      await pyodide.runPythonAsync(code, { globals: scope, filename: "solution.py" });
      self.postMessage({ type: "done", status: "finished", output: lines.join("\\n") });
    } catch (error) {
      const message = String(error.message || error);
      const missing = message.match(/ModuleNotFoundError: No module named '([^']+)'/);
      if (missing) {
        try {
          pyodide.globals.get("compile")(code, "solution.py", "exec");
          self.postMessage({ type: "done", status: "checked", missing: missing[1], output: lines.join("\\n") });
          return;
        } catch (syntax) {
          self.postMessage({ type: "done", status: "error", output: trim(String(syntax.message || syntax)) });
          return;
        }
      }
      self.postMessage({ type: "done", status: "error", output: [...lines, trim(message)].filter(Boolean).join("\\n") });
    } finally {
      scope.destroy();
    }
  };

  // Keep the traceback from the candidate's file down, without the
  // interpreter's own frames above it.
  function trim(text) {
    const all = text.trim().split("\\n");
    const start = all.findIndex((line) => line.includes('File "solution.py"'));
    return start > 0 ? ["Traceback (most recent call last):", ...all.slice(start)].join("\\n") : text.trim();
  }
`;

let worker: Worker | null = null;
let warm = false;

function boot() {
  const url = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
  worker = new Worker(url);
  warm = false;
  return worker;
}

export function runPython(
  code: string,
  { onPhase, timeoutMs = 10_000 }: { onPhase?: RunPhase; timeoutMs?: number } = {},
): Promise<RunResult> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  const current = worker ?? boot();
  if (!warm) onPhase?.("Loading Python, first run only…");

  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: Omit<RunResult, "ms">) => {
      clearTimeout(timer);
      current.onmessage = null;
      resolve({ ...result, ms: ms() });
    };
    // The clock for the code itself starts once Python is up.
    const arm = () => {
      onPhase?.("Running…");
      timer = setTimeout(() => {
        current.terminate();
        worker = null;
        finish({
          status: "timeout",
          output: "",
          note: `Stopped after ${timeoutMs / 1000}s. Look for a loop that never ends.`,
        });
      }, timeoutMs);
    };

    current.onmessage = ({ data }) => {
      if (data.type === "ready") {
        warm = true;
        arm();
      } else if (data.type === "failed") {
        worker = null;
        finish({
          status: "error",
          output: "",
          note: "Python could not load. Check your connection and run again.",
        });
      } else if (data.type === "done") {
        finish(
          data.status === "checked"
            ? {
                status: "checked",
                output: data.output,
                note: `Syntax is fine. It imports "${data.missing}", which cannot run in the browser, so it was checked but not run.`,
              }
            : { status: data.status, output: data.output },
        );
      }
    };
    current.onerror = () => {
      worker = null;
      finish({
        status: "error",
        output: "",
        note: "Python could not load. Check your connection and run again.",
      });
    };
    if (warm) arm();
    current.postMessage(code);
  });
}
