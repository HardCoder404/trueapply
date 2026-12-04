"use client";

import { Banknote, ChevronDown, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

import type { JobFilters } from "../schemas";
import { SearchFields } from "./search-fields";

const salaryFloors = [5, 10, 20, 30, 50];
const keys = ["q", "location", "min", "remote", "skill"] as const;

function salaryLabel(min?: string) {
  return min ? `₹${min}L and up` : "Any salary";
}

// The board URL for a set of filters, leaving out anything empty so the
// address only says what is actually being searched.
function boardHref(filters: Partial<Record<(typeof keys)[number], string>>) {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key]?.trim();
    if (value && !(key === "min" && value === "0")) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

function current(filters: JobFilters) {
  return {
    q: filters.q,
    location: filters.location,
    min: filters.min ? String(filters.min) : undefined,
    remote: filters.remote,
    skill: filters.skill,
  };
}

export function JobFiltersForm({ filters }: { filters: JobFilters }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const now = current(filters);

  function go(
    form: HTMLFormElement,
    change: Partial<Record<(typeof keys)[number], string>> = {},
  ) {
    const data = new FormData(form);
    const next = {
      ...Object.fromEntries(keys.map((key) => [key, data.get(key)?.toString()])),
      ...change,
    };
    startTransition(() => router.push(boardHref(next), { scroll: false }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(event.currentTarget);
  }

  const active = [
    now.q && { key: "q", label: `“${now.q}”` },
    now.location && { key: "location", label: `In ${now.location}` },
    now.min && { key: "min", label: `₹${now.min}L and up` },
    now.remote && { key: "remote", label: "Remote only" },
    now.skill && { key: "skill", label: `Skill: ${now.skill}` },
  ].filter((chip): chip is { key: (typeof keys)[number]; label: string } =>
    Boolean(chip),
  );

  return (
    <form
      // A fresh form whenever the filters change from outside it, say when a
      // chip is removed, so the fields never show a stale value.
      key={boardHref(now)}
      ref={formRef}
      method="get"
      action="/jobs"
      role="search"
      onSubmit={onSubmit}
      aria-busy={pending}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="flex flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5">
        <SearchFields q={filters.q} location={filters.location} />
        <Button type="submit" size="lg" className="h-12 px-8 text-base sm:h-14 sm:px-10">
          Search
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <input type="hidden" name="min" value={now.min ?? ""} />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Minimum salary: ${salaryLabel(now.min)}`}
            className={cn(
              "group/salary inline-flex h-11 items-center gap-2 rounded-full border border-input bg-card pr-3.5 pl-4 text-sm font-medium transition-colors outline-none hover:bg-secondary/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 data-[state=open]:border-ring",
              now.min &&
                "border-primary bg-accent text-accent-foreground hover:bg-accent",
            )}
          >
            <Banknote className="size-4 opacity-70" aria-hidden />
            {salaryLabel(now.min)}
            <ChevronDown
              className="size-4 opacity-60 transition-transform group-data-[state=open]/salary:rotate-180"
              aria-hidden
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" sideOffset={6} className="w-44">
            <DropdownMenuLabel>Minimum salary a year</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={now.min ?? ""}
              onValueChange={(value) => go(formRef.current!, { min: value })}
            >
              <DropdownMenuRadioItem value="">Any salary</DropdownMenuRadioItem>
              {salaryFloors.map((floor) => (
                <DropdownMenuRadioItem key={floor} value={String(floor)}>
                  ₹{floor}L and up
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 text-sm font-medium has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground">
          <input
            type="checkbox"
            name="remote"
            value="1"
            defaultChecked={Boolean(now.remote)}
            onChange={(event) => go(event.currentTarget.form!)}
            className="size-4 accent-primary"
          />
          Remote only
        </label>

        {now.skill && <input type="hidden" name="skill" value={now.skill} />}
      </div>

      {active.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-muted-foreground">Showing</span>
          {active.map((chip) => (
            <Link
              key={chip.key}
              href={boardHref({ ...now, [chip.key]: undefined })}
              scroll={false}
              aria-label={`Remove ${chip.label}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent pr-2 pl-3 font-medium text-accent-foreground transition-colors hover:bg-primary/15"
            >
              {chip.label}
              <X className="size-3.5" aria-hidden />
            </Link>
          ))}
          <Link
            href="/jobs"
            scroll={false}
            className="ml-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            Clear all
          </Link>
        </div>
      )}
    </form>
  );
}
