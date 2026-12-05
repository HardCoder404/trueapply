"use client";

import {
  ArrowRight,
  ChevronDown,
  Clock,
  FileCode2,
  LoaderCircle,
  Play,
  RotateCcw,
  TerminalSquare,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import dynamic from "next/dynamic";
import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";

import { recordSnapshot, submitChallenge, type SubmissionState } from "../actions";
import { runCode, runnable, runTranscript, type RunResult } from "../runner";
import { challengeLanguageLabels, type ChallengeLanguage } from "../schemas";
import { saveEvent } from "../proctor/save";
import { ChallengeTimer, TimerPill } from "./challenge-timer";

const CodeEditor = dynamic(() => import("./code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="h-full bg-[#0f1117]" aria-hidden />,
});

type SubmissionFormProps = {
  challengeId: string;
  language: string | null;
  starterCode: string;
  initialCode: string;
  restored: boolean;
  // On the AI-allowed track pasting is part of the job.
  allowPaste?: boolean;
  // When the clock runs out. The editor hands in what it holds at that
  // moment, so nothing typed is lost.
  endsAt: string;
  // The tables a SQL answer runs against.
  sqlSetup: { sql: string; source: string } | null;
};

const extensions: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  python: "py",
  sql: "sql",
};

function fileName(language: string | null, code: string) {
  if (!language) return "answer.md";
  const ext = extensions[language] ?? "txt";
  const jsx = /from ['"]react['"]/.test(code) && (ext === "js" || ext === "ts");
  return `solution.${ext}${jsx ? "x" : ""}`;
}

// What to do to see something, per language, when a run prints nothing.
const quietHint: Record<string, string> = {
  javascript:
    "Nothing was printed. Call your function and console.log the result to see it.",
  typescript:
    "Nothing was printed. Call your function and console.log the result to see it.",
  python: "Nothing was printed. Call your function and print() the result to see it.",
  sql: "The statements ran and returned no rows.",
};

const statusLook: Record<RunResult["status"], { label: string; tone: string }> = {
  finished: { label: "Finished", tone: "text-emerald-400" },
  error: { label: "Error", tone: "text-rose-400" },
  checked: { label: "Checked, not run", tone: "text-amber-300" },
  timeout: { label: "Stopped", tone: "text-amber-300" },
};

// Replaces everything in the editor as an ordinary edit, so it lands even
// mid-typing and Cmd/Ctrl+Z takes it back.
function replaceAll(editor: ReactCodeMirrorRef | null, text: string) {
  const view = editor?.view;
  if (!view) return false;
  view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
  view.focus();
  return true;
}

const bar = "flex items-center gap-2 border-white/10 px-3 text-white/60";

export function SubmissionForm({
  challengeId,
  language,
  starterCode,
  initialCode,
  restored,
  allowPaste = false,
  endsAt,
  sqlSetup,
}: SubmissionFormProps) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    submitChallenge,
    null,
  );
  const [answer, setAnswer] = useState(initialCode);
  const [result, setResult] = useState<RunResult | null>(null);
  const [phase, setPhase] = useState<string | null>(null);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // The code from before a reset, kept for a few seconds so it can be undone.
  const [undo, setUndo] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [ran, setRan] = useState(false);
  const [pasteNotice, setPasteNotice] = useState(false);
  const integrity = useRef({
    pasteAttempts: 0,
    tabSwitches: 0,
    hiddenSince: 0,
    hiddenMs: 0,
    openedAt: 0,
  });
  const latest = useRef({ code: initialCode, sent: null as string | null });
  const formRef = useRef<HTMLFormElement>(null);
  const editor = useRef<ReactCodeMirrorRef>(null);
  const [timeUp, setTimeUp] = useState(false);
  const canRun = runnable(language);
  const isCode = language !== null;
  const running = phase !== null;
  const locked = pending || timeUp;

  // The editor's contents every half minute, so the company can replay how
  // the answer came together. The starter code goes first as the baseline.
  useEffect(() => {
    const snapshot = () => {
      const code = latest.current.code;
      if (code === latest.current.sent) return;
      latest.current.sent = code;
      void recordSnapshot({ challengeId, code }).then(() => setSavedAt(new Date()));
    };
    snapshot();
    const id = setInterval(snapshot, 30_000);
    // Leaving the editor (Exit, another page, another tab) keeps the last
    // edits rather than waiting for the next half minute.
    const flush = () => {
      const code = latest.current.code;
      if (code === latest.current.sent) return Promise.resolve();
      latest.current.sent = code;
      return recordSnapshot({ challengeId, code, leaving: true });
    };
    const onHidden = () => document.hidden && void flush();
    // Exit asks for the save and waits for it before leaving the page.
    const onFlush = (event: Event) =>
      (event as CustomEvent<Promise<unknown>[]>).detail.push(flush());
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener(saveEvent, onFlush);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener(saveEvent, onFlush);
      void flush();
    };
  }, [challengeId]);

  useEffect(() => {
    integrity.current.openedAt = Date.now();
    const onVisibility = () => {
      const now = Date.now();
      if (document.hidden) {
        integrity.current.tabSwitches += 1;
        integrity.current.hiddenSince = now;
      } else if (integrity.current.hiddenSince) {
        integrity.current.hiddenMs += now - integrity.current.hiddenSince;
        integrity.current.hiddenSince = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // At 0:00 the form submits itself with whatever is in the editor.
  useEffect(() => {
    const wait = new Date(endsAt).getTime() - Date.now();
    const id = setTimeout(() => setTimeUp(true), Math.max(0, wait));
    return () => clearTimeout(id);
  }, [endsAt]);
  useEffect(() => {
    if (timeUp) formRef.current?.requestSubmit();
  }, [timeUp]);

  useEffect(() => {
    if (undo === null) return;
    const id = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(id);
  }, [undo]);

  const onPasteBlocked = useCallback(() => {
    integrity.current.pasteAttempts += 1;
    setPasteNotice(true);
  }, []);

  function blockPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    onPasteBlocked();
  }

  function changeAnswer(value: string) {
    latest.current.code = value;
    setAnswer(value);
  }

  // Through the editor itself, so the change is never held back while the
  // editor is still settling a keystroke.
  function setCode(text: string) {
    if (!replaceAll(editor.current, text)) changeAnswer(text);
  }

  function reset() {
    if (answer === starterCode) return;
    setUndo(answer);
    setCode(starterCode);
  }

  function undoReset() {
    if (undo === null) return;
    setCode(undo);
    setUndo(null);
  }

  function submitWithSignals(formData: FormData) {
    const { pasteAttempts, tabSwitches, hiddenMs, openedAt } = integrity.current;
    formData.set(
      "integrity",
      JSON.stringify({
        pasteAttempts,
        tabSwitches,
        activeSeconds: openedAt
          ? Math.max(0, Math.round((Date.now() - openedAt - hiddenMs) / 1000))
          : 0,
      }),
    );
    formAction(formData);
  }

  // Stable, so the editor's Cmd/Ctrl+Enter binding is set up once. It reads
  // the code from the ref the editor keeps current.
  const busy = useRef(false);
  const run = useCallback(async () => {
    const code = latest.current.code;
    if (!language || !runnable(language) || busy.current || !code.trim()) return;
    busy.current = true;
    setConsoleOpen(true);
    setPhase("Running…");
    try {
      setResult(await runCode(language, code, { sqlSetup, onPhase: setPhase }));
      setRan(true);
    } catch (error) {
      setResult({ status: "error", output: String(error), ms: 0 });
    } finally {
      busy.current = false;
      setPhase(null);
    }
  }, [language, sqlSetup]);

  // Things worth a second look before an answer becomes final.
  const warnings = [
    ...(answer.trim() === starterCode.trim()
      ? ["The editor still holds only the starter code."]
      : []),
    ...(canRun && !ran ? ["You have not run your code yet."] : []),
    ...(result?.status === "error" ? ["Your last run ended with an error."] : []),
  ];

  const label = language
    ? (challengeLanguageLabels[language as ChallengeLanguage] ?? language)
    : "Written answer";

  return (
    <form
      ref={formRef}
      data-attempt-form
      onReset={keepTyped()}
      action={submitWithSignals}
      className="relative flex min-h-0 flex-col lg:h-full"
    >
      <TimerPill
        endsAt={endsAt}
        className="absolute bottom-[-0.375rem] left-0 z-10 hidden -translate-x-[calc(50%+0.5rem)] lg:flex"
      />
      <input type="hidden" name="challengeId" value={challengeId} />
      <input type="hidden" name="runOutput" value={result ? runTranscript(result) : ""} />
      {timeUp && <input type="hidden" name="timeUp" value="1" />}
      <textarea name="answer" value={answer} readOnly hidden aria-hidden tabIndex={-1} />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-[#0f1117] text-white shadow-[0_8px_30px_-12px_rgb(16_24_40/0.45)] ring-1 ring-black/20">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#151821] py-2 pr-2 pl-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 items-center gap-2 rounded-lg bg-white/[0.06] px-3 font-mono text-[13px] text-white/90">
              <FileCode2 className="size-3.5 text-[#61afef]" aria-hidden />
              {fileName(language, starterCode)}
            </span>
            <span
              className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-white lg:hidden"
              title="Time left. The clock keeps running if you leave the page; at 0:00 your code is submitted."
            >
              <Clock className="size-3.5 text-white/60" aria-hidden />
              <ChallengeTimer endsAt={endsAt} />
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {isCode &&
              (undo !== null ? (
                <button
                  type="button"
                  onClick={undoReset}
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-[13px] text-white transition-colors hover:bg-white/15"
                >
                  <Undo2 className="size-3.5" aria-hidden />
                  Undo reset
                </button>
              ) : (
                <button
                  type="button"
                  onClick={reset}
                  disabled={locked || answer === starterCode}
                  title="Put the starter code back"
                  className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  Reset
                </button>
              ))}
            <Dialog open={confirming} onOpenChange={setConfirming}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  disabled={locked}
                  size="sm"
                  className="h-8 px-3.5 text-[13px]"
                >
                  {pending ? "Grading…" : timeUp ? "Submitting…" : "Submit"}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold tracking-tight">
                    Submit your answer?
                  </DialogTitle>
                  <DialogDescription className="leading-relaxed">
                    You still have{" "}
                    <span className="font-semibold text-foreground">
                      <ChallengeTimer endsAt={endsAt} />
                    </span>{" "}
                    left. Once submitted your answer is final and grading starts, then you
                    explain it in a few short questions.
                  </DialogDescription>
                </DialogHeader>
                {warnings.length > 0 && (
                  <ul className="space-y-1.5 rounded-xl bg-warning px-4 py-3 text-sm text-warning-foreground">
                    {warnings.map((warning) => (
                      <li key={warning} className="flex gap-2">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                        {warning}
                      </li>
                    ))}
                  </ul>
                )}
                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline" className="h-10 px-5 text-sm">
                      Keep working
                    </Button>
                  </DialogClose>
                  <Button
                    type="button"
                    className="h-10 px-5 text-sm"
                    onClick={() => {
                      setConfirming(false);
                      formRef.current?.requestSubmit();
                    }}
                  >
                    Submit for grading
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {state?.message && (
          <p role="alert" className="bg-amber-400/15 px-4 py-2 text-sm text-amber-200">
            {state.message}
          </p>
        )}
        {state?.errors?.answer?.[0] && (
          <p role="alert" className="bg-amber-400/15 px-4 py-2 text-sm text-amber-200">
            {state.errors.answer[0]}
          </p>
        )}

        {/* Editor */}
        <div className="min-h-[22rem] flex-1 overflow-hidden lg:min-h-0">
          {isCode ? (
            <CodeEditor
              value={answer}
              language={language}
              onChange={changeAnswer}
              onPasteBlocked={onPasteBlocked}
              allowPaste={allowPaste}
              readOnly={locked}
              onRun={run}
              onCursor={setCursor}
              editorRef={editor}
            />
          ) : (
            <textarea
              value={answer}
              onChange={(event) => changeAnswer(event.target.value)}
              onPaste={allowPaste ? undefined : blockPaste}
              readOnly={locked}
              aria-label="Your answer"
              className="block h-full min-h-[22rem] w-full resize-none bg-transparent p-4 text-sm leading-relaxed text-white/90 outline-none placeholder:text-white/30"
              placeholder="Write your answer here."
            />
          )}
        </div>

        {/* Console */}
        {canRun && (
          <section
            aria-label="Console"
            className={cn(
              "flex flex-col border-t border-white/10 bg-[#0b0d12]",
              consoleOpen && "h-52 lg:h-[34%] lg:min-h-40",
            )}
          >
            <div className={cn(bar, "h-10 shrink-0 justify-between pr-2 text-xs")}>
              <span className="flex items-center gap-2">
                <TerminalSquare className="size-3.5" aria-hidden />
                <span className="font-semibold text-white/80">Console</span>
                {running ? (
                  <span className="text-white/60">{phase}</span>
                ) : (
                  result && (
                    <span className={statusLook[result.status].tone}>
                      {statusLook[result.status].label}
                      <span className="text-white/40"> · {result.ms} ms</span>
                    </span>
                  )
                )}
              </span>
              <span className="flex items-center gap-1">
                {result && !running && (
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="rounded px-2 py-1 hover:bg-white/10 hover:text-white"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={run}
                  disabled={running || locked || !answer.trim()}
                  title="Run (⌘/Ctrl + Enter)"
                  className="ml-1 flex h-7 items-center gap-1.5 rounded-md bg-emerald-500/15 px-3 text-[12.5px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                >
                  {running ? (
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Play className="size-3 fill-current" aria-hidden />
                  )}
                  Run
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleOpen((open) => !open)}
                  aria-label={consoleOpen ? "Hide console" : "Show console"}
                  aria-expanded={consoleOpen}
                  className="rounded p-1 hover:bg-white/10 hover:text-white"
                >
                  <ChevronDown
                    className={cn(
                      "size-4 transition-transform",
                      !consoleOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
              </span>
            </div>
            {consoleOpen && (
              <div
                aria-live="polite"
                className="min-h-0 flex-1 overflow-auto px-4 pb-4 font-mono text-[12.5px] leading-relaxed"
              >
                {running ? (
                  <p className="text-white/50">{phase}</p>
                ) : result ? (
                  <>
                    {result.note && <p className="mb-2 text-white/50">{result.note}</p>}
                    <pre
                      className={cn(
                        "whitespace-pre-wrap",
                        result.status === "error" ? "text-rose-300" : "text-white/85",
                      )}
                    >
                      {result.output ||
                        (result.status === "finished" ? (
                          <span className="text-white/40">{quietHint[language!]}</span>
                        ) : null)}
                    </pre>
                  </>
                ) : (
                  <p className="text-white/40">
                    Run your code to see its output here. Shortcut: ⌘/Ctrl + Enter.
                    {language === "sql" &&
                      (sqlSetup
                        ? ` Queries run on Postgres with ${sqlSetup.source}.`
                        : " Queries run on an empty Postgres database.")}
                    {language === "python" && " Python runs in your browser."}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Status bar */}
        <div
          className={cn(
            bar,
            "h-7 shrink-0 justify-between border-t bg-[#151821] text-[11.5px] lg:pl-24",
          )}
        >
          <span className="flex min-w-0 items-center gap-3">
            {isCode && (
              <span className="tabular-nums">
                Ln {cursor.line}, Col {cursor.column}
              </span>
            )}
            <span>{label}</span>
            {pasteNotice ? (
              <span className="text-amber-300">Paste is off; type your answer</span>
            ) : (
              <span className="hidden sm:inline">
                {allowPaste ? "Paste on" : "Paste off"}
              </span>
            )}
          </span>
          <span className="truncate">
            {savedAt
              ? `Autosaved ${savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
              : restored
                ? "Restored from autosave"
                : "Autosaves every 30 s"}
            <span className="hidden xl:inline"> · submits itself at 0:00</span>
          </span>
        </div>
      </div>
    </form>
  );
}
