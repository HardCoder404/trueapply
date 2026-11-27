"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { keepTyped } from "@/lib/keep-typed";

import { bulkMoveStage, type StageState } from "../actions";
import { nextStages } from "../schemas";
import { stageLabels } from "./stage-badge";

export const bulkFormId = "bulk-stage";

export function BulkBar() {
  const [state, formAction, pending] = useActionState<StageState, FormData>(
    bulkMoveStage,
    null,
  );

  return (
    <form
      onReset={keepTyped(Boolean(state?.saved))}
      id={bulkFormId}
      action={formAction}
      className="sticky top-[4.5rem] z-30 grid gap-2 rounded-3xl border border-border bg-background/95 p-2 shadow-soft backdrop-blur sm:grid-cols-[auto_1fr_auto] sm:items-center"
    >
      <label className="sr-only" htmlFor="bulk-stage-select">
        Move selected to
      </label>
      <Select id="bulk-stage-select" name="stage" required defaultValue="">
        <option value="" disabled>
          Move selected to…
        </option>
        {nextStages.map((stage) => (
          <option key={stage} value={stage}>
            {stageLabels[stage]}
          </option>
        ))}
      </Select>
      <div>
        <label className="sr-only" htmlFor="bulk-reason">
          Reason
        </label>
        <Input
          id="bulk-reason"
          name="reason"
          required
          minLength={8}
          maxLength={400}
          placeholder="Reason every selected candidate will read"
        />
        {(state?.message || state?.errors?.reason?.[0]) && (
          <p className="mt-1.5 px-4 text-xs text-destructive">
            {state?.errors?.reason?.[0] ?? state?.message}
          </p>
        )}
        {state?.saved ? (
          <p className="mt-1.5 px-4 text-xs font-medium text-success-foreground">
            Updated {state.saved} application{state.saved === 1 ? "" : "s"}.
          </p>
        ) : null}
      </div>
      <Button type="submit" disabled={pending} variant="outline" className="h-11 px-4">
        {pending ? "Saving…" : "Apply to selected"}
      </Button>
    </form>
  );
}
