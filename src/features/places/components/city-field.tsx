"use client";

import { LoaderCircle, MapPin } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { CityMatch } from "../search";

// A city, with suggestions as it is typed. Picking one fills in the usual
// spelling; anything typed that matches nothing is kept as it is.
export function CityField({
  id,
  name,
  defaultValue = "",
  placeholder = "Bengaluru, India",
  required,
  withCountry = true,
  describedBy,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  // A job's location reads "Bengaluru"; where someone lives reads
  // "Bengaluru, India".
  withCountry?: boolean;
  describedBy?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [matches, setMatches] = useState<CityMatch[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  // Only what the person types is searched, not a saved or picked value.
  const [typed, setTyped] = useState(false);
  const listId = useId();

  useEffect(() => {
    const query = value.split(",")[0].trim();
    if (!typed || query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/city-search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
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
  }, [value, typed]);

  function pick(city: CityMatch) {
    setTyped(false);
    setValue(withCountry ? `${city.name}, ${city.country}` : city.name);
    setMatches([]);
    setOpen(false);
  }

  const showing =
    open &&
    typed &&
    value.split(",")[0].trim().length >= 2 &&
    (matches.length > 0 || loading);

  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        value={value}
        placeholder={placeholder}
        required={required}
        maxLength={80}
        autoComplete="off"
        role="combobox"
        aria-expanded={showing}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          setTyped(true);
          setValue(event.target.value);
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
      {showing && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Cities"
          className="absolute inset-x-0 top-full z-20 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-soft"
        >
          {matches.length === 0 && (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              Searching
            </li>
          )}
          {matches.map((city, index) => (
            <li
              key={`${city.name}-${city.region}-${city.country}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Mouse down, not click, so the input's blur doesn't close the list first.
              onMouseDown={(event) => {
                event.preventDefault();
                pick(city);
              }}
              onMouseEnter={() => setActive(index)}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2",
                index === active && "bg-accent",
              )}
            >
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground"
              >
                <MapPin className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{city.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[city.region, city.country].filter(Boolean).join(", ")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
