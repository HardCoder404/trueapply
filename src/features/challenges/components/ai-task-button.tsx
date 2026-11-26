"use client";

import { Bot } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { addAiChallenge, type SubmissionState } from "../actions";

// Adds one AI-allowed review task to the role. Writing it takes a few
// seconds, and the writer can be busy.
export function AiTaskButton({ jobId }: { jobId: string }) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    addAiChallenge,
    null,
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="jobId" value={jobId} />
      {state?.message && (
        <p role="alert" className="text-xs text-warning-foreground">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        <Bot data-icon="inline-start" />
        {pending ? "Writing the task…" : "Add an AI-review task"}
      </Button>
    </form>
  );
}
