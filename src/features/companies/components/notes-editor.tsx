"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CompanyNote } from "@/db/schema";

type Row = CompanyNote & { key: string };

// A short ordered list of titled lines: the company's values, or the rounds
// of its hiring process. Each row posts as `${prefix}Title` and
// `${prefix}Detail`, in order.
export function NotesEditor({
  prefix,
  defaultNotes,
  max,
  titleLabel,
  titlePlaceholder,
  detailPlaceholder,
  addLabel,
  numbered,
}: {
  prefix: string;
  defaultNotes: CompanyNote[];
  max: number;
  titleLabel: string;
  titlePlaceholder: string;
  detailPlaceholder: string;
  addLabel: string;
  numbered?: boolean;
}) {
  const [rows, setRows] = useState<Row[]>(() =>
    defaultNotes.map((note) => ({ ...note, key: crypto.randomUUID() })),
  );

  function move(index: number, by: number) {
    setRows((current) => {
      const next = [...current];
      const [row] = next.splice(index, 1);
      next.splice(index + by, 0, row);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      {rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
          Nothing added yet.
        </p>
      )}
      <ol className="space-y-3">
        {rows.map((row, index) => (
          <li key={row.key} className="flex gap-3 rounded-2xl bg-secondary/60 p-3">
            {numbered && (
              <span
                aria-hidden
                className="mt-2.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
              >
                {index + 1}
              </span>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <Input
                name={`${prefix}Title`}
                aria-label={`${titleLabel} ${index + 1}`}
                defaultValue={row.title}
                placeholder={titlePlaceholder}
                required
                maxLength={60}
              />
              <Input
                name={`${prefix}Detail`}
                aria-label={`${titleLabel} ${index + 1}, in a line`}
                defaultValue={row.detail ?? ""}
                placeholder={detailPlaceholder}
                maxLength={200}
              />
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              <button
                type="button"
                aria-label={`Remove ${titleLabel.toLowerCase()} ${index + 1}`}
                onClick={() =>
                  setRows((current) => current.filter((_, at) => at !== index))
                }
                className="tap-target grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
              {numbered && index > 0 && (
                <button
                  type="button"
                  aria-label={`Move ${titleLabel.toLowerCase()} ${index + 1} up`}
                  onClick={() => move(index, -1)}
                  className="tap-target grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
                >
                  <ArrowUp className="size-4" aria-hidden />
                </button>
              )}
              {numbered && index < rows.length - 1 && (
                <button
                  type="button"
                  aria-label={`Move ${titleLabel.toLowerCase()} ${index + 1} down`}
                  onClick={() => move(index, 1)}
                  className="tap-target grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"
                >
                  <ArrowDown className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {rows.length < max && (
        <Button
          type="button"
          variant="outline"
          className="h-10 px-4"
          onClick={() =>
            setRows((current) => [
              ...current,
              { title: "", detail: null, key: crypto.randomUUID() },
            ])
          }
        >
          <Plus data-icon="inline-start" />
          {addLabel}
        </Button>
      )}
    </div>
  );
}
