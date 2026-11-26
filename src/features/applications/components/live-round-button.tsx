"use client";

import { Radio } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";

import { requestLiveRound, type LiveRoundState } from "../actions";

export function LiveRoundButton({ applicationId }: { applicationId: string }) {
  const [state, formAction, pending] = useActionState<LiveRoundState, FormData>(
    requestLiveRound,
    null,
  );

  return (
    <form action={formAction} className="flex flex-col items-start gap-1.5 sm:items-end">
      <input type="hidden" name="applicationId" value={applicationId} />
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        <Radio data-icon="inline-start" />
        {pending ? "Writing the task…" : "Request a live round"}
      </Button>
      {state?.message && (
        <p
          role="alert"
          className="max-w-56 text-xs text-warning-foreground sm:text-right"
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
