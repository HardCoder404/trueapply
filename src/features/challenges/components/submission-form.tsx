"use client";

import { ArrowRight, Clock, Play } from "lucide-react";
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
import { challengeLanguageLabels, type ChallengeLanguage } from "../schemas";
import { ChallengeTimer } from "./challenge-timer";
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
  // When the clock runs out. The editor hands in what it holds at that
  // moment, so nothing typed is lost.
  endsAt: string;
};

export function SubmissionForm({
  challengeId,
  language,
  initialCode,
  restored,
  allowPaste = false,
  endsAt,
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
  const formRef = useRef<HTMLFormElement>(null);
  const [timeUp, setTimeUp] = useState(false);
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

  // At 0:00 the form submits itself with whatever is in the editor.
  useEffect(() => {
    const wait = new Date(endsAt).getTime() - Date.now();
    const id = setTimeout(() => setTimeUp(true), Math.max(0, wait));
    return () => clearTimeout(id);
  }, [endsAt]);
  useEffect(() => {
    if (timeUp) formRef.current?.requestSubmit();
  }, [timeUp]);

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
    <form
      ref={formRef}
      onReset={keepTyped()}
      action={submitWithSignals}
      className="space-y-4"
    >
      <input type="hidden" name="challengeId" value={challengeId} />
      <input type="hidden" name="runOutput" value={runOutput} />
      {timeUp && <input type="hidden" name="timeUp" value="1" />}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] focus-within:border-ring">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="h-6 px-2.5">
              {language
                ? (challengeLanguageLabels[language as ChallengeLanguage] ?? language)
                : "Written answer"}
            </Badge>
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-accent px-3 text-xs font-semibold text-accent-foreground">
              <Clock className="size-3.5" aria-hidden />
              <ChallengeTimer endsAt={endsAt} />
              <span className="font-normal">left</span>
            </span>
          </div>
          {canRun && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={run}
              disabled={running || !answer.trim()}
              className="h-8"
            >
              <Play data-icon="inline-start" />
              {running ? "Running…" : "Run code"}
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
        <div className="overflow-hidden rounded-2xl bg-ink text-white">
          <p className="border-b border-white/10 px-4 py-2 text-xs font-medium text-white/60">
            Output
          </p>
          <pre className="max-h-48 overflow-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
            {runOutput}
          </pre>
        </div>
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
        <p className="text-xs leading-relaxed text-muted-foreground">
          {restored ? "Restored from your last autosave. " : ""}
          Your work saves every 30 seconds. The clock keeps running if you leave the page,
          and at 0:00 whatever you have is submitted for you. One attempt per challenge.
        </p>
        <Button type="submit" disabled={pending} className="h-11 shrink-0 px-5 text-sm">
          {pending ? "Grading…" : timeUp ? "Submitting…" : "Submit for grading"}
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </form>
  );
}
