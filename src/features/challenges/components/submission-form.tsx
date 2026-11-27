"use client";

import { ArrowRight, Play } from "lucide-react";
import dynamic from "next/dynamic";
import {
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
} from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { keepTyped } from "@/lib/keep-typed";

import { recordSnapshot, submitChallenge, type SubmissionState } from "../actions";
import { runJavascript } from "./run-javascript";

const CodeEditor = dynamic(() => import("./code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="min-h-[26rem] motion-safe:animate-pulse" aria-hidden />,
});

type SubmissionFormProps = {
  challengeId: string;
  language: string | null;
  initialCode: string;
  restored: boolean;
  // On the AI-allowed track pasting is part of the job.
  allowPaste?: boolean;
};

export function SubmissionForm({
  challengeId,
  language,
  initialCode,
  restored,
  allowPaste = false,
}: SubmissionFormProps) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    submitChallenge,
    null,
  );
  const [answer, setAnswer] = useState(initialCode);
  const [runOutput, setRunOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [pasteNotice, setPasteNotice] = useState(false);
  const integrity = useRef({
    pasteAttempts: 0,
    tabSwitches: 0,
    hiddenSince: 0,
    hiddenMs: 0,
    openedAt: 0,
  });
  const latest = useRef({ code: initialCode, sent: null as string | null });
  const canRun = language === "javascript";
  const isCode = language !== null;

  // The editor's contents every half minute, so the company can replay how
  // the answer came together. The starter code goes first as the baseline.
  useEffect(() => {
    const snapshot = () => {
      const code = latest.current.code;
      if (code === latest.current.sent) return;
      latest.current.sent = code;
      void recordSnapshot({ challengeId, code });
    };
    snapshot();
    const id = setInterval(snapshot, 30_000);
    return () => clearInterval(id);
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

  async function run() {
    setRunning(true);
    setRunOutput(await runJavascript(answer));
    setRunning(false);
  }

  return (
    <form onReset={keepTyped()} action={submitWithSignals} className="space-y-4">
      <input type="hidden" name="challengeId" value={challengeId} />
      <input type="hidden" name="runOutput" value={runOutput} />

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft focus-within:border-ring">
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <Badge variant="secondary">{language ?? "written answer"}</Badge>
          {canRun && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={run}
              disabled={running || !answer.trim()}
            >
              <Play data-icon="inline-start" />
              {running ? "Running…" : "Run"}
            </Button>
          )}
        </div>
        {isCode ? (
          <CodeEditor
            value={answer}
            language={language}
            onChange={changeAnswer}
            onPasteBlocked={onPasteBlocked}
            allowPaste={allowPaste}
          />
        ) : (
          <textarea
            value={answer}
            onChange={(event) => changeAnswer(event.target.value)}
            onPaste={allowPaste ? undefined : blockPaste}
            aria-label="Your answer"
            rows={14}
            className="block w-full resize-y bg-card p-4 text-sm leading-relaxed outline-none"
            placeholder="Write your answer here."
          />
        )}
        <textarea
          name="answer"
          value={answer}
          readOnly
          hidden
          aria-hidden
          tabIndex={-1}
        />
      </div>

      {pasteNotice && (
        <p className="text-xs text-muted-foreground">
          Pasting is off during a challenge. Type your answer; the company can see paste
          attempts.
        </p>
      )}

      {canRun && runOutput && (
        <pre className="max-h-48 overflow-auto rounded-2xl bg-secondary p-4 text-xs leading-relaxed whitespace-pre-wrap tabular-nums">
          {runOutput}
        </pre>
      )}

      {state?.errors?.answer?.[0] && (
        <p className="text-sm text-warning-foreground">{state.errors.answer[0]}</p>
      )}
      {state?.message && (
        <p
          role="alert"
          className="rounded-2xl bg-warning px-4 py-3 text-sm text-warning-foreground"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {restored ? "Restored from your last autosave. " : ""}Saved every 30 seconds.
          One attempt per challenge; grading takes a few seconds.
        </p>
        <Button type="submit" disabled={pending} className="h-11 px-5 text-sm">
          {pending ? "Grading…" : "Submit for grading"}
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </form>
  );
}
