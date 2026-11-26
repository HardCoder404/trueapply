"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { prepareDefense, type SubmissionState } from "../actions";

export function PrepareDefenseButton({ challengeId }: { challengeId: string }) {
  const [state, formAction, pending] = useActionState<SubmissionState, FormData>(
    prepareDefense,
    null,
  );

  return (
    <form action={formAction} className="mt-5 flex flex-wrap items-center gap-3">
      <input type="hidden" name="challengeId" value={challengeId} />
      <Button type="submit" disabled={pending} className="h-11 px-5 text-sm">
        {pending ? "Writing your questions…" : "Get my questions"}
      </Button>
      {state?.message && (
        <p role="alert" className="text-sm text-warning-foreground">
          {state.message}
        </p>
      )}
    </form>
  );
}
