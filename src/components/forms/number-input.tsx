"use client";

import { useRef, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { keepNumber, type NumberKind } from "@/lib/number-text";

type NumberInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "inputMode" | "min" | "max" | "step"
> & {
  kind?: NumberKind;
  // The largest value it takes; a key that would go past it does nothing.
  max?: number;
  // Places after the point, for a decimal.
  places?: number;
};

// A text field that only ever holds a number. Letters and other stray
// characters are dropped as they are typed or pasted, and the caret stays
// where the person left it. The server still checks the value.
export function NumberInput({
  kind = "digits",
  max,
  places = 2,
  onChange,
  onFocus,
  ...props
}: NumberInputProps) {
  // The last value it held, to fall back to when a key goes past the maximum.
  const last = useRef("");

  return (
    <Input
      type={kind === "phone" ? "tel" : "text"}
      inputMode={kind === "phone" ? "tel" : kind === "decimal" ? "decimal" : "numeric"}
      {...props}
      onFocus={(event) => {
        last.current = event.currentTarget.value;
        onFocus?.(event);
      }}
      onChange={(event) => {
        const input = event.currentTarget;
        const typed = input.value;
        let next = keepNumber(typed, kind, places);
        if (max !== undefined && next && Number(next) > max) next = last.current;
        if (next !== typed) {
          const caret = input.selectionStart ?? typed.length;
          const at = Math.min(
            keepNumber(typed.slice(0, caret), kind, places).length,
            next.length,
          );
          input.value = next;
          input.setSelectionRange(at, at);
        }
        last.current = next;
        onChange?.(event);
      }}
    />
  );
}
