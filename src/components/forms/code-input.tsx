"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

type CodeInputProps = {
  id: string;
  length?: number;
  value: string;
  onChange: (value: string) => void;
  // Called as soon as the last digit is in, and on Enter once it is.
  onComplete: (code: string) => void;
  // While a code is being sent or checked: it keeps focus but takes no keys.
  busy?: boolean;
  invalid?: boolean;
  describedBy?: string;
};

// A one-time code drawn as a row of boxes. Underneath is one ordinary input
// laid over the boxes, so typing, pasting and the phone's own suggestion from
// the incoming text all work the way they do in any field; the boxes only
// show what it holds and where the next digit goes.
export function CodeInput({
  id,
  length = 6,
  value,
  onChange,
  onComplete,
  busy = false,
  invalid = false,
  describedBy,
}: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const next = Math.min(value.length, length - 1);

  return (
    <div className="relative">
      <div
        aria-hidden
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
      >
        {Array.from({ length }, (_, index) => (
          <div
            key={index}
            className={cn(
              "grid h-13 place-items-center rounded-2xl border border-border bg-card text-xl font-semibold tabular-nums transition-[border-color,box-shadow,opacity]",
              invalid && "border-destructive/50",
              focused && !busy && index === next && "border-ring ring-3 ring-ring/25",
              busy && "opacity-60",
            )}
          >
            {value[index] ??
              (focused && !busy && index === next ? (
                <span className="h-6 w-px animate-pulse bg-foreground" />
              ) : null)}
          </div>
        ))}
      </div>
      <input
        id={id}
        value={value}
        readOnly={busy}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={length}
        aria-label={`${length}-digit code`}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // The caret always sits after the last digit, where the boxes show it.
        onSelect={(event) => {
          const input = event.currentTarget;
          if (input.selectionStart !== input.value.length)
            input.setSelectionRange(input.value.length, input.value.length);
        }}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, length);
          onChange(digits);
          if (digits.length === length) onComplete(digits);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (value.length === length) onComplete(value);
        }}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
