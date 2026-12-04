"use client";

import {
  ArrowDownWideNarrow,
  Banknote,
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronDown,
  Gauge,
  Globe,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useTransition, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { companySizes } from "@/lib/constants";
import { cn } from "@/lib/utils";

import type { JobFilters } from "../schemas";
import { SearchFields } from "./search-fields";

const keys = [
  "q",
  "location",
  "min",
  "remote",
  "skill",
  "score",
  "posted",
  "size",
  "verified",
  "sort",
] as const;
type Key = (typeof keys)[number];
type Values = Partial<Record<Key, string>>;

type Option = { value: string; label: string; short?: string };

const hiddenKeys = ["min", "score", "posted", "size", "skill", "sort"] as const;

const menus: {
  key: Key;
  icon: LucideIcon;
  heading: string;
  any: string;
  options: Option[];
  // How the pill and the chip read once something is picked.
  chip: (label: string) => string;
}[] = [
  {
    key: "min",
    icon: Banknote,
    heading: "Minimum salary a year",
    any: "Any salary",
    options: [5, 10, 20, 30, 50].map((l) => ({
      value: String(l),
      label: `₹${l}L and up`,
      short: `₹${l}L+`,
    })),
    chip: (label) => label,
  },
  {
    key: "score",
    icon: Gauge,
    heading: "Reality Score",
    any: "Any score",
    options: [
      { value: "likely", label: "Likely real and up", short: "Likely real+" },
      { value: "verified", label: "Verified only", short: "Verified score" },
    ],
    chip: (label) => label,
  },
  {
    key: "posted",
    icon: CalendarClock,
    heading: "Posted",
    any: "Any time",
    options: [
      { value: "1", label: "Last 24 hours" },
      { value: "7", label: "Last 7 days" },
      { value: "30", label: "Last 30 days" },
    ],
    chip: (label) => `Posted ${label.toLowerCase()}`,
  },
  {
    key: "size",
    icon: Building2,
    heading: "Company size",
    any: "Any size",
    options: companySizes.map((size) => ({ value: size, label: `${size} people` })),
    chip: (label) => label,
  },
];

const sorts: Option[] = [
  { value: "", label: "Best Reality Score" },
  { value: "new", label: "Newest first" },
  { value: "salary", label: "Highest salary" },
  { value: "closing", label: "Closing soon" },
];

// The board URL for a set of filters, leaving out anything empty so the
// address only says what is actually being searched.
function boardHref(values: Values) {
  const params = new URLSearchParams();
  for (const key of keys) {
    const value = values[key]?.trim();
    if (value && !(key === "min" && value === "0")) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/jobs?${query}` : "/jobs";
}

function valuesOf(filters: JobFilters): Values {
  return {
    q: filters.q,
    location: filters.location,
    min: filters.min ? String(filters.min) : undefined,
    remote: filters.remote,
    skill: filters.skill,
    score: filters.score,
    posted: filters.posted,
    size: filters.size,
    verified: filters.verified,
    sort: filters.sort,
  };
}

const pill =
  "inline-flex h-10 items-center gap-2 rounded-full border border-input bg-card px-3.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-secondary/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25";
const pillOn = "border-primary bg-accent text-accent-foreground hover:bg-accent";

function FilterMenu({
  icon: Icon,
  heading,
  label,
  active,
  value,
  options,
  onPick,
  align = "start",
}: {
  icon: LucideIcon;
  heading: string;
  label: ReactNode;
  active: boolean;
  value: string;
  options: Option[];
  onPick: (value: string) => void;
  align?: "start" | "end";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${heading}: ${options.find((o) => o.value === value)?.label}`}
        className={cn("group/menu shrink-0 self-start", pill, "pr-3", active && pillOn)}
      >
        <Icon className="size-4 opacity-70" aria-hidden />
        {label}
        <ChevronDown
          className="size-4 opacity-60 transition-transform group-data-[state=open]/menu:rotate-180"
          aria-hidden
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} sideOffset={6} className="w-auto min-w-48">
        <DropdownMenuLabel>{heading}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onPick}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Toggle({
  name,
  checked,
  icon: Icon,
  children,
  onToggle,
}: {
  name: Key;
  checked: boolean;
  icon: LucideIcon;
  children: string;
  onToggle: (form: HTMLFormElement) => void;
}) {
  return (
    <label
      className={cn(
        pill,
        "shrink-0 cursor-pointer has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground",
      )}
    >
      <input
        type="checkbox"
        name={name}
        value="1"
        defaultChecked={checked}
        onChange={(event) => onToggle(event.currentTarget.form!)}
        className="sr-only"
      />
      <Icon className="size-4 opacity-70" aria-hidden />
      {children}
    </label>
  );
}

export function JobFiltersForm({ filters }: { filters: JobFilters }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const now = valuesOf(filters);

  function go(form: HTMLFormElement, change: Values = {}) {
    const data = new FormData(form);
    const next: Values = {
      ...Object.fromEntries(keys.map((key) => [key, data.get(key)?.toString()])),
      ...change,
    };
    startTransition(() => router.push(boardHref(next), { scroll: false }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go(event.currentTarget);
  }

  function pick(key: Key, value: string) {
    if (formRef.current) go(formRef.current, { [key]: value });
  }

  const chips: { key: Key; label: string }[] = [];
  if (now.q) chips.push({ key: "q", label: `“${now.q}”` });
  if (now.location) chips.push({ key: "location", label: `In ${now.location}` });
  for (const menu of menus) {
    const option = menu.options.find((o) => o.value === now[menu.key]);
    if (option) chips.push({ key: menu.key, label: menu.chip(option.label) });
  }
  if (now.remote) chips.push({ key: "remote", label: "Remote only" });
  if (now.verified) chips.push({ key: "verified", label: "Verified companies" });
  if (now.skill) chips.push({ key: "skill", label: `Skill: ${now.skill}` });

  const sortLabel = sorts.find((s) => s.value === (now.sort ?? ""))!.label;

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
      className="mx-auto w-full max-w-5xl"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5">
        <SearchFields q={filters.q} location={filters.location} />
        <Button
          type="submit"
          size="lg"
          className="h-12 gap-2 px-6 text-base sm:h-12 sm:px-7"
        >
          <Search className="size-[18px]" strokeWidth={2.5} aria-hidden />
          Search
        </Button>
      </div>

      {/* The menus are not form fields, so their values ride along here for
          the search button and the toggles to keep. */}
      {hiddenKeys.map((key) => (
        <input key={key} type="hidden" name={key} value={now[key] ?? ""} />
      ))}

      {/* One row: it scrolls sideways on a phone instead of stacking. */}
      <div className="relative -mx-4 mt-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0 lg:justify-center [&::-webkit-scrollbar]:hidden">
        {menus.map((menu) => {
          const option = menu.options.find((o) => o.value === now[menu.key]);
          return (
            <FilterMenu
              key={menu.key}
              icon={menu.icon}
              heading={menu.heading}
              label={option ? (option.short ?? option.label) : menu.any}
              active={Boolean(option)}
              value={now[menu.key] ?? ""}
              options={[{ value: "", label: menu.any }, ...menu.options]}
              onPick={(value) => pick(menu.key, value)}
            />
          );
        })}
        <Toggle name="remote" icon={Globe} checked={Boolean(now.remote)} onToggle={go}>
          Remote only
        </Toggle>
        <Toggle
          name="verified"
          icon={BadgeCheck}
          checked={Boolean(now.verified)}
          onToggle={go}
        >
          Verified company
        </Toggle>
      </div>

      <div className="mt-4 flex flex-col-reverse gap-3 border-t border-border pt-4 text-sm sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {chips.length ? (
            <>
              {chips.map((chip) => (
                <Link
                  key={chip.key}
                  href={boardHref({ ...now, [chip.key]: undefined })}
                  scroll={false}
                  aria-label={`Remove ${chip.label}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent pr-2 pl-3 font-medium whitespace-nowrap text-accent-foreground transition-colors hover:bg-primary/15"
                >
                  {chip.label}
                  <X className="size-3.5" aria-hidden />
                </Link>
              ))}
              <Link
                href={boardHref({ sort: now.sort })}
                scroll={false}
                className="ml-1 font-semibold whitespace-nowrap text-primary underline-offset-4 hover:underline"
              >
                Clear all
              </Link>
            </>
          ) : (
            <span className="py-2 text-muted-foreground">
              No filters yet. Pick any above.
            </span>
          )}
        </div>
        <FilterMenu
          icon={ArrowDownWideNarrow}
          heading="Sort by"
          label={sortLabel}
          active={false}
          value={now.sort ?? ""}
          options={sorts}
          onPick={(value) => pick("sort", value)}
          align="end"
        />
      </div>
    </form>
  );
}
