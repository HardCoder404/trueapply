"use client";

import { Briefcase, LayoutGrid, MapPin, Search, Sparkles } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";

import type { SuggestField, Suggestion, SuggestionKind } from "../suggest";

const icons: Record<SuggestionKind, typeof Briefcase> = {
  role: Briefcase,
  skill: Sparkles,
  category: LayoutGrid,
  location: MapPin,
};

const kindLabels: Record<SuggestionKind, string> = {
  role: "Role",
  skill: "Skill",
  category: "Category",
  location: "Location",
};

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// Answers already fetched this visit, keyed by field and text, so moving the
// caret back through a word never refetches.
const answers = new Map<string, Suggestion[]>();

async function fetchSuggestions(field: SuggestField, query: string, signal: AbortSignal) {
  const key = `${field}:${normalize(query)}`;
  const known = answers.get(key);
  if (known) return known;

  const params = new URLSearchParams({ field, q: query.trim() });
  const response = await fetch(`/api/jobs/suggest?${params}`, { signal });
  if (!response.ok) return [];
  const data = (await response.json()) as { items: Suggestion[] };
  answers.set(key, data.items);
  return data.items;
}

function useSuggestions(field: SuggestField, value: string, open: boolean) {
  const key = `${field}:${normalize(value)}`;
  const [fetched, setFetched] = useState<{ key: string; items: Suggestion[] } | null>(
    null,
  );

  useEffect(() => {
    if (!open || answers.has(key)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchSuggestions(field, value, controller.signal)
        .then((items) => setFetched({ key, items }))
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [field, value, key, open]);

  // The last answer stays on screen while the next one is on its way, so the
  // list never blinks between keystrokes.
  return answers.get(key) ?? fetched?.items ?? null;
}

// Bolds the parts of a label that the typed words hit.
function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = normalize(query)
    .split(" ")
    .filter((token) => token.length > 1);
  if (!tokens.length) return text;
  const parts = text.split(new RegExp(`(${tokens.map(escape).join("|")})`, "i"));
  return parts.map((part, index) =>
    index % 2 ? (
      <mark key={index} className="bg-transparent font-bold text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function countLabel(count: number) {
  if (!count) return "No open roles yet";
  return `${count} open role${count === 1 ? "" : "s"}`;
}

type SuggestInputProps = {
  field: SuggestField;
  name: string;
  label: string;
  placeholder: string;
  icon: ReactNode;
  defaultValue?: string;
  className?: string;
};

function SuggestInput({
  field,
  name,
  label,
  placeholder,
  icon,
  defaultValue = "",
  className,
}: SuggestInputProps) {
  const listId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Set while choose() hands focus back, so that focus does not reopen the list.
  const refocusing = useRef(false);
  const items = useSuggestions(field, value, open);

  // Clicks anywhere else close the list; clicks inside keep it, including on
  // its scrollbar, which a blur handler would not allow.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const typed = value.trim();
  const visible = open && items !== null && (items.length > 0 || typed !== "");
  const heading = typed
    ? "Suggestions"
    : field === "q"
      ? "Popular right now"
      : "Where the open roles are";

  function choose(item: Suggestion) {
    setValue(item.value);
    setOpen(false);
    setActive(-1);
    if (document.activeElement !== input.current) {
      refocusing.current = true;
      input.current?.focus();
      refocusing.current = false;
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      if (open) event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (!visible || !items?.length) {
      if (event.key === "ArrowDown") setOpen(true);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index <= 0 ? items.length - 1 : index - 1));
    } else if (event.key === "Enter" && active >= 0) {
      event.preventDefault();
      choose(items[active]);
    }
  }

  return (
    <div ref={wrapper} className="relative min-w-0 flex-1">
      <label className={cn("flex items-center gap-3", className)}>
        {icon}
        <span className="sr-only">{label}</span>
        <input
          ref={input}
          name={name}
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={visible}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(event) => {
            setValue(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => {
            if (!refocusing.current) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="h-11 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
        />
      </label>

      {visible && (
        <div className="absolute top-full left-0 z-30 mt-3 w-full animate-in rounded-3xl border border-border bg-popover p-2 text-left shadow-lift duration-150 fade-in-0 slide-in-from-top-1 motion-reduce:animate-none sm:min-w-[22rem]">
          <p className="px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {heading}
          </p>
          {items.length ? (
            <ul
              id={listId}
              role="listbox"
              aria-label={`${label} suggestions`}
              className="max-h-80 overflow-y-auto"
            >
              {items.map((item, index) => {
                const Icon = icons[item.kind];
                const selected = index === active;
                const countTone = selected
                  ? "text-accent-foreground/70"
                  : "text-muted-foreground";
                return (
                  <li
                    key={`${item.kind}:${item.label}`}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => choose(item)}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-sm transition-colors duration-100",
                      selected
                        ? "bg-accent text-accent-foreground"
                        : "text-foreground/80",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full",
                        selected ? "bg-primary/15" : "bg-secondary",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span className="sr-only">{kindLabels[item.kind]}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">
                        <Highlight text={item.label} query={value} />
                      </span>
                      <span className={cn("block text-xs sm:hidden", countTone)}>
                        {countLabel(item.count)}
                      </span>
                    </span>
                    <span className={cn("hidden shrink-0 text-xs sm:block", countTone)}>
                      {countLabel(item.count)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-3 pt-1 pb-2 text-sm text-muted-foreground">
              {field === "q"
                ? `No open roles mention “${typed}” yet.`
                : `No open roles in “${typed}” yet.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// The keyword and location boxes of the job search, each with a typeahead
// fed by /api/jobs/suggest. Used by the hero and the board's filter bar.
export function SearchFields({ q, location }: { q?: string; location?: string }) {
  return (
    <>
      <SuggestInput
        field="q"
        name="q"
        label="Job title or keyword"
        placeholder="Job Title or Keyword"
        defaultValue={q}
        icon={<Search className="size-5 shrink-0 text-foreground/70" />}
        className="px-3 sm:px-0"
      />
      <span aria-hidden className="hidden h-7 w-px bg-border sm:block" />
      <SuggestInput
        field="location"
        name="location"
        label="Location"
        placeholder="Location"
        defaultValue={location}
        icon={<MapPin className="size-5 shrink-0 text-foreground/70" />}
        className="px-3 sm:px-4"
      />
    </>
  );
}
