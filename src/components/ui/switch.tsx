import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// A checkbox drawn as a switch. It stays a real checkbox, so it submits with
// its form and works without script.
function Switch({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return (
    <span
      data-slot="switch"
      className={cn("relative inline-flex h-6 w-11 shrink-0", className)}
    >
      <input
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden
        className="size-full rounded-full bg-input transition-colors peer-checked:bg-brand peer-focus-visible:ring-3 peer-focus-visible:ring-ring/40 peer-disabled:opacity-50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
      />
    </span>
  );
}

export { Switch };
