"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ClipboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { keepTyped } from "@/lib/keep-typed";

import { submitDefense, type SubmissionState } from "../actions";

type DefenseFormProps = {
  challengeId: string;
  questions: string[];
  endsAt: string;
};

export function DefenseForm({ challengeId, questions, endsAt }: DefenseFormProps) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    submitDefense,
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const signals = useRef({ pasteAttempts: 0, tabSwitches: 0, openedAt: 0, sent: false });
  const [pasteNotice, setPasteNotice] = useState(false);

  useEffect(() => {
    signals.current.openedAt = Date.now();
    const onVisibility = () => {
      if (document.hidden) signals.current.tabSwitches += 1;
    };
    document.addEventListener("visibilitychange", onVisibility);
    // When the clock runs out, whatever is typed goes in as the answer.
    const remaining = new Date(endsAt).getTime() - Date.now();
    const timer = setTimeout(
      () => {
        if (!signals.current.sent) formRef.current?.requestSubmit();
      },
      Math.max(0, remaining),
    );
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
    };
  }, [endsAt]);

  function blockPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    signals.current.pasteAttempts += 1;
    setPasteNotice(true);
  }

  function submitWithSignals(formData: FormData) {
    const { pasteAttempts, tabSwitches, openedAt } = signals.current;
    signals.current.sent = true;
    formData.set(
      "integrity",
      JSON.stringify({
        pasteAttempts,
        tabSwitches,
        activeSeconds: openedAt
          ? Math.max(0, Math.round((Date.now() - openedAt) / 1000))
          : 0,
      }),
    );
    formAction(formData);
  }

  return (
    <form
      onReset={keepTyped()}
      ref={formRef}
      action={submitWithSignals}
      className="space-y-5"
    >
      <input type="hidden" name="challengeId" value={challengeId} />

      <ol className="space-y-5">
        {questions.map((question, index) => (
          <li key={question}>
            <label
              htmlFor={`answer_${index}`}
              className="block text-[15px] leading-relaxed font-medium"
            >
              <span className="mr-2 text-muted-foreground tabular-nums">
                {index + 1}.
              </span>
              {question}
            </label>
            <Textarea
              id={`answer_${index}`}
              name={`answer_${index}`}
              rows={3}
              maxLength={1500}
              onPaste={blockPaste}
              placeholder="In your own words. Two or three sentences is plenty."
              className="mt-2"
            />
          </li>
        ))}
      </ol>

      {pasteNotice && (
        <p className="text-xs text-muted-foreground">
          Pasting is off during the round. Type your answer; the company can see paste
          attempts.
        </p>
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
          Unanswered questions score zero. Checking takes a few seconds.
        </p>
        <Button type="submit" disabled={pending} className="h-11 px-5 text-sm">
          {pending ? "Checking…" : "Submit answers"}
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </form>
  );
}
