"use client";

import { Link2, Pencil, Plus, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import { Field } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { ProfileLink } from "@/db/schema";

import { linkHost, maxExtraLinks, siteName } from "../links";

type Row = ProfileLink & { key: number };

// The links a person adds beyond the fixed four. Each is added or changed in a
// small window and sent with the form as a pair of hidden fields, so nothing
// is saved until the whole profile is.
export function ExtraLinks({
  initial,
  error,
}: {
  initial: ProfileLink[];
  error?: string;
}) {
  const next = useRef(initial.length);
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((link, key) => ({ ...link, key })),
  );
  // The row being changed, "new" for one being added, null when closed.
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [named, setNamed] = useState(false);
  const [problem, setProblem] = useState<{ url?: string; label?: string }>({});

  function open(row?: Row) {
    setEditing(row ? row.key : "new");
    setUrl(row?.url ?? "");
    setLabel(row?.label ?? "");
    setNamed(Boolean(row));
    setProblem({});
  }

  function changeUrl(value: string) {
    setUrl(value);
    // Until the person names the link, a known site names it for them.
    if (!named) setLabel(siteName(value.trim()) ?? "");
  }

  function save() {
    const address = url.trim();
    const host = /^https?:\/\//.test(address) ? linkHost(address) : null;
    if (!host) {
      setProblem({ url: "Use a full link starting with https://" });
      return;
    }
    const name = label.trim() || siteName(address) || host;
    if (name.length > 30) {
      setProblem({ label: "Keep the name under 30 characters" });
      return;
    }
    const link = { label: name, url: address };
    setRows((current) =>
      editing === "new"
        ? [...current, { ...link, key: next.current++ }]
        : current.map((row) => (row.key === editing ? { ...row, ...link } : row)),
    );
    setEditing(null);
  }

  function onEnter(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    }
  }

  return (
    <div className="mt-6">
      {rows.length > 0 && (
        <ul className="mb-3 grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-border py-2 pr-1.5 pl-3"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                <Link2 className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{row.label}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {linkHost(row.url)}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => open(row)}
                aria-label={`Change ${row.label}`}
              >
                <Pencil />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  setRows((current) => current.filter((item) => item.key !== row.key))
                }
                aria-label={`Remove ${row.label}`}
              >
                <X />
              </Button>
              <input type="hidden" name="linkLabel" value={row.label} />
              <input type="hidden" name="linkUrl" value={row.url} />
            </li>
          ))}
        </ul>
      )}

      {rows.length < maxExtraLinks ? (
        <button
          type="button"
          onClick={() => open()}
          className="tap-target flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3 text-sm font-medium text-primary transition-colors hover:border-ring/60 hover:bg-accent/40"
        >
          <Plus className="size-4" aria-hidden />
          Add another link
          {rows.length > 0 && (
            <span className="font-normal text-muted-foreground">
              {rows.length} of {maxExtraLinks}
            </span>
          )}
        </button>
      ) : (
        <p className="text-sm text-muted-foreground">
          That is all {maxExtraLinks}. Remove one to add another.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-muted-foreground">
          {error}
        </p>
      )}

      <Dialog
        open={editing !== null}
        onOpenChange={(isOpen) => !isOpen && setEditing(null)}
      >
        <DialogContent className="gap-5 sm:max-w-md sm:p-7">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold tracking-tight">
              {editing === "new" ? "Add a link" : "Change this link"}
            </DialogTitle>
            <DialogDescription className="text-pretty">
              Any page that shows your work, like a LeetCode profile, a Dribbble shot or a
              blog. It shows on your portfolio and CV with the rest.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4" onKeyDown={onEnter}>
            <Field id="extra-link-url" label="Link" error={problem.url}>
              <Input
                id="extra-link-url"
                type="url"
                inputMode="url"
                placeholder="https://"
                value={url}
                onChange={(event) => changeUrl(event.target.value)}
                aria-invalid={Boolean(problem.url)}
                maxLength={300}
                autoFocus
              />
            </Field>
            <Field
              id="extra-link-label"
              label="Name"
              hint="The words people click. Left empty, the site's name is used."
              error={problem.label}
            >
              <Input
                id="extra-link-label"
                value={label}
                onChange={(event) => {
                  setLabel(event.target.value);
                  setNamed(true);
                }}
                aria-describedby="extra-link-label-hint"
                placeholder="LeetCode"
                maxLength={40}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" onClick={save}>
              {editing === "new" ? "Add link" : "Save link"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
