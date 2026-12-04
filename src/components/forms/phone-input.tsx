"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { Popover } from "radix-ui";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";

import { NumberInput } from "@/components/forms/number-input";
import { flagOf, joinPhone, splitPhone } from "@/lib/dial";
import { cn } from "@/lib/utils";

type DialCode = { iso: string; name: string; dial: string };

type PhoneInputProps = {
  // The id of the number field, which the label points at.
  id: string;
  // The form field the whole number is sent as: code, a space, the rest.
  name: string;
  codes: DialCode[];
  defaultValue?: string | null;
  // The country picked when the saved number does not say.
  defaultCountry?: string;
  describedBy?: string;
  invalid?: boolean;
};

// A phone number as a country picked from a searchable list, then the rest
// typed beside it. A number pasted with its + code picks the country itself.
export function PhoneInput({
  id,
  name,
  codes,
  defaultValue,
  defaultCountry = "IN",
  describedBy,
  invalid = false,
}: PhoneInputProps) {
  const fallback = codes.find((code) => code.iso === defaultCountry) ?? codes[0];
  const [first] = useState(() => splitPhone(defaultValue ?? "", codes, fallback));
  const [code, setCode] = useState(first.code);
  const [number, setNumber] = useState(first.number);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const picked = useRef(false);
  const numberField = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => {
    const typed = query.trim().toLowerCase().replace(/^\+/, "");
    if (!typed) return codes;
    // Digits look up the calling code, anything else the country's name.
    if (/^[\d ]+$/.test(typed)) {
      const digits = typed.replace(/\D/g, "");
      return codes.filter((item) => item.dial.replace(/\D/g, "").startsWith(digits));
    }
    // Names that start with what was typed come first: "ind" is India
    // before British Indian Ocean Territory.
    const starts = (item: DialCode) => item.name.toLowerCase().startsWith(typed);
    return codes
      .filter(
        (item) =>
          item.name.toLowerCase().includes(typed) || item.iso.toLowerCase() === typed,
      )
      .sort((a, b) => Number(starts(b)) - Number(starts(a)));
  }, [codes, query]);

  function pick(item: DialCode) {
    picked.current = true;
    setCode(item);
    setOpen(false);
  }

  function move(to: number) {
    const next = Math.max(0, Math.min(to, matches.length - 1));
    setActive(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") move(active + 1);
    else if (event.key === "ArrowUp") move(active - 1);
    else if (event.key === "Enter" && matches[active]) pick(matches[active]);
    else return;
    event.preventDefault();
  }

  return (
    <div
      className={cn(
        "flex h-11 w-full items-center rounded-full border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25",
        invalid && "border-destructive ring-3 ring-destructive/15",
      )}
    >
      <input type="hidden" name={name} value={joinPhone(code.dial, number)} />
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          setQuery("");
          // Opens on the country already picked, not at the top of the list.
          setActive(Math.max(0, codes.indexOf(code)));
        }}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label={`Country code, ${code.name} ${code.dial}`}
            className="flex h-full shrink-0 items-center gap-1.5 rounded-l-full pr-2.5 pl-4 text-sm font-medium outline-none hover:bg-secondary/70 focus-visible:bg-secondary"
          >
            <span aria-hidden className="text-base leading-none">
              {flagOf(code.iso)}
            </span>
            <span className="tabular-nums">{code.dial}</span>
            <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            collisionPadding={16}
            // After a pick the caret goes on to the number, not back here.
            onOpenAutoFocus={() =>
              requestAnimationFrame(() =>
                list.current
                  ?.querySelector("[aria-selected=true]")
                  ?.scrollIntoView({ block: "center" }),
              )
            }
            onCloseAutoFocus={(event) => {
              if (!picked.current) return;
              picked.current = false;
              event.preventDefault();
              numberField.current?.focus();
            }}
            className="z-50 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lift"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                  list.current?.scrollTo({ top: 0 });
                }}
                onKeyDown={onSearchKey}
                placeholder="Search country or code"
                role="combobox"
                aria-label="Search countries"
                aria-expanded
                aria-controls={`${id}-countries`}
                aria-activedescendant={
                  matches[active] ? `${id}-country-${matches[active].iso}` : undefined
                }
                className="h-10 w-full rounded-xl bg-secondary pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <ul
              ref={list}
              id={`${id}-countries`}
              role="listbox"
              aria-label="Countries"
              className="mt-1.5 max-h-64 overflow-y-auto overscroll-contain"
            >
              {matches.map((item, index) => (
                <li
                  key={item.iso}
                  id={`${id}-country-${item.iso}`}
                  role="option"
                  aria-selected={item.iso === code.iso}
                  onClick={() => pick(item)}
                  onMouseMove={() => index !== active && setActive(index)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
                    index === active && "bg-secondary",
                  )}
                >
                  <span aria-hidden className="text-base leading-none">
                    {flagOf(item.iso)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                  <span className="text-muted-foreground tabular-nums">{item.dial}</span>
                  <Check
                    className={cn(
                      "size-4 text-primary",
                      item.iso !== code.iso && "invisible",
                    )}
                    aria-hidden
                  />
                </li>
              ))}
            </ul>
            {!matches.length && (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                No country matches “{query.trim()}”.
              </p>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      <span aria-hidden className="h-5 w-px shrink-0 bg-border" />
      <NumberInput
        ref={numberField}
        id={id}
        kind="phone"
        autoComplete="tel-national"
        placeholder="98765 43210"
        value={number}
        onChange={(event) => {
          const typed = event.currentTarget.value;
          // A number typed or pasted with its + code picks that country,
          // once a digit past the code shows which code it is.
          const split = typed.startsWith("+") ? splitPhone(typed, codes, code) : null;
          if (split && !split.number.startsWith("+") && /\d/.test(split.number)) {
            setCode(split.code);
            setNumber(split.number);
          } else {
            setNumber(typed);
          }
        }}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        maxLength={20}
        className="h-full flex-1 rounded-none rounded-r-full border-0 bg-transparent pl-3 shadow-none focus-visible:ring-0 aria-invalid:ring-0"
      />
    </div>
  );
}
