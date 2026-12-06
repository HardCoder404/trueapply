"use client";

import { Building2, GraduationCap, LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { OrgLogo } from "./org-logo";

type Match = { name: string; domain: string | null };

// A name field that suggests real companies or colleges as you type, with
// their logos. Picking one also keeps its website, for the logo on the
// profile; anything typed that matches nothing is saved just as typed.
export function OrgField({
  kind,
  id,
  name,
  defaultValue = "",
  defaultDomain = null,
  placeholder,
  invalid,
}: {
  kind: "company" | "school";
  id: string;
  name: string;
  defaultValue?: string;
  defaultDomain?: string | null;
  placeholder: string;
  invalid?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [domain, setDomain] = useState(defaultDomain);
  const [matches, setMatches] = useState<Match[]>([]);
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
          `/api/org-search?kind=${kind}&q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        const found: Match[] = response.ok ? await response.json() : [];
        setMatches(found);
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
  }, [value, kind]);

  function pick(match: Match) {
    typed.current = false;
    setValue(match.name);
    setDomain(match.domain);
    setMatches([]);
    setOpen(false);
  }

  const showing = open && value.trim().length >= 2 && (matches.length > 0 || loading);
  const Fallback = kind === "school" ? GraduationCap : Building2;

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        required
        autoComplete="off"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          typed.current = true;
          setValue(event.target.value);
          setDomain(null);
          setOpen(true);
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
      <input type="hidden" name="domain" value={domain ?? ""} />
      {showing && (
        <ul
          id={listId}
          role="listbox"
          aria-label={kind === "school" ? "Colleges" : "Companies"}
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-soft"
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
                  <Fallback className="size-4" />
                </span>
              </OrgLogo>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{match.name}</span>
                {match.domain && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {match.domain}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
