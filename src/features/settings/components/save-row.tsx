import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { SettingsState } from "../actions";

// The foot of a settings form: the save button, anything that sits beside it,
// and what came back from the last save.
export function SaveRow({
  state,
  pending,
  children,
}: {
  state: SettingsState;
  pending: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="submit" disabled={pending} className="h-11 px-5 text-sm">
        {pending ? "Saving…" : "Save changes"}
      </Button>
      {children}
      {state?.saved && (
        <Badge variant="success" role="status" className="h-7 px-3">
          Saved.
        </Badge>
      )}
      {state?.message && (
        <p role="alert" className="text-sm text-warning-foreground">
          {state.message}
        </p>
      )}
    </div>
  );
}
