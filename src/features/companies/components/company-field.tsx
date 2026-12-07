"use client";

import { Building2, LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { VerifiedTick } from "@/components/layout/verified-tick";
import { Input } from "@/components/ui/input";
import { OrgLogo } from "@/features/settings/components/background/org-logo";
import { cn } from "@/lib/utils";

import type { CompanyMatch } from "../search";

// The company name, with suggestions as it is typed: companies already on
// TrueApply first, then known companies elsewhere. Nothing has to be picked;
// a name that matches nothing is kept as typed.
export function CompanyField({
  id,
  name,
  invalid,
  describedBy,
  onPick,
  onType,
}: {
  id: string;
  name: string;
  invalid?: boolean;
  describedBy?: string;
  onPick: (match: CompanyMatch) => void;
  onType: () => void;
}) {
  const [value, setValue] = useState("");
  const [matches, setMatches] = useState<CompanyMatch[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const typed = useRef(false);
  const listId = useId();

  useEffect(() => {
    const query = value.trim();
    if (!typed.current || query.length < 2) {
      setMatches([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/company-search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        setMatches(response.ok ? await response.json() : []);
        setActive(-1);
      } catch {
        // A newer keystroke took over, or the search is down: typing still works.
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  function pick(match: CompanyMatch) {
    typed.current = false;
    setValue(match.name);
    setMatches([]);
    setOpen(false);
    onPick(match);
  }

  const showing = open && value.trim().length >= 2 && (matches.length > 0 || loading);

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        value={value}
        placeholder="Start typing, like Razorpay"
        required
        maxLength={120}
        autoComplete="off"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          typed.current = true;
          setValue(event.target.value);
          setOpen(true);
          onType();
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (!showing || !matches.length) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const last = matches.length - 1;
            setActive((index) =>
              event.key === "ArrowDown"
                ? Math.min(index + 1, last)
                : Math.max(index - 1, -1),
            );
          } else if (event.key === "Enter" && active >= 0) {
            event.preventDefault();
            pick(matches[active]);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {showing && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Companies"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-soft"
        >
          {matches.length === 0 && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              Searching
            </li>
          )}
          {matches.map((match, index) => (
            <li
              key={`${match.name}-${match.domain}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Mouse down, not click, so the input's blur doesn't close the list first.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(match);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2",
                index === active && "bg-accent",
              )}
            >
              <OrgLogo domain={match.domain} className="size-9 rounded-lg">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"
                >
                  <Building2 className="size-4" />
                </span>
              </OrgLogo>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <span className="truncate">{match.name}</span>
                  {match.member?.verified && <VerifiedTick className="size-3.5" />}
                </span>
                {match.domain && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {match.domain}
                  </span>
                )}
              </span>
              {match.member && (
                <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                  On TrueApply
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
