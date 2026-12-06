"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { keepTyped } from "@/lib/keep-typed";

import { deleteEntry, type EntryState } from "../../background-actions";

export type Errors = Record<string, string | undefined>;

type EntryDialogProps = {
  kind: "experience" | "education" | "projects";
  // Present when an entry is being edited rather than added.
  id?: string;
  // A visible word on the add button, for empty sections. Otherwise just +.
  label?: string;
  // "experience" etc., for the button's accessible name.
  noun: string;
  title: string;
  description: string;
  action: (previous: EntryState, formData: FormData) => Promise<EntryState>;
  fields: (errors: Errors) => ReactNode;
  // Shown under the form, outside it: the project screenshot picker.
  extra?: ReactNode;
};

// The + or pencil beside an entry, and the form it opens. The form lives in
// the dialog's content, so it starts clean every time the dialog opens.
export function EntryDialog(props: EntryDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {props.label ? (
          <Button
            variant="outline"
            className="h-9 shrink-0 px-4 text-sm"
            aria-label={`Add ${props.noun}`}
          >
            <Plus data-icon="inline-start" />
            {props.label}
          </Button>
        ) : props.id ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground"
            aria-label={`Edit ${props.noun}`}
          >
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-muted-foreground"
            aria-label={`Add ${props.noun}`}
          >
            <Plus className="size-5" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-2xl"
        // Escape in an open suggestion list closes the list, not the form.
        onEscapeKeyDown={(event) => {
          const focused = document.activeElement;
          if (
            focused?.getAttribute("role") === "combobox" &&
            focused.getAttribute("aria-expanded") === "true"
          )
            event.preventDefault();
        }}
      >
        <div className="border-b border-border px-6 pt-6 pb-4">
          <DialogTitle className="text-lg font-bold tracking-tight">
            {props.title}
          </DialogTitle>
          <DialogDescription className="mt-1">{props.description}</DialogDescription>
        </div>
        <EntryForm {...props} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function EntryForm({
  kind,
  id,
  noun,
  action,
  fields,
  extra,
  onSaved,
}: EntryDialogProps & { onSaved: () => void }) {
  const [state, formAction, pending] = useActionState(action, null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (state?.saved) onSaved();
  }, [state?.saved, onSaved]);

  const errors = Object.fromEntries(
    Object.entries(state?.errors ?? {}).map(([key, list]) => [key, list?.[0]]),
  );

  return (
    <>
      <form action={formAction} onReset={keepTyped()} id={`${kind}-form`} noValidate>
        {id && <input type="hidden" name="id" value={id} />}
        <input type="hidden" name="kind" value={kind} />
        <div className="grid gap-5 px-6 py-5 sm:grid-cols-2">{fields(errors)}</div>
      </form>
      {extra && <div className="border-t border-border px-6 py-5">{extra}</div>}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-border bg-popover px-6 py-4">
        {id &&
          (confirming ? (
            <Button
              type="submit"
              form={`${kind}-form`}
              formAction={deleteEntry}
              variant="destructive"
              className="h-10 px-4 text-sm"
            >
              <Trash2 data-icon="inline-start" />
              Delete for good
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirming(true)}
              className="h-10 px-3 text-sm text-muted-foreground hover:text-destructive"
            >
              <Trash2 data-icon="inline-start" />
              Delete {noun}
            </Button>
          ))}
        {state?.message && (
          <p role="alert" className="text-sm text-warning-foreground">
            {state.message}
          </p>
        )}
        <Button
          type="submit"
          form={`${kind}-form`}
          disabled={pending}
          className="ml-auto h-10 px-5 text-sm"
        >
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </>
  );
}
