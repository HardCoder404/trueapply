import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Native select styled like Input: a pill with the same border, focus ring and
// height. The browser's own arrow is swapped for one that sits inside the pill
// at the same inset as the text, and an unpicked placeholder reads as one.
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span data-slot="select-wrap" className={cn("relative inline-flex", className)}>
      <select
        data-slot="select"
        className="h-11 w-full min-w-0 cursor-pointer appearance-none truncate rounded-full border border-input bg-card pr-11 pl-4 text-sm transition-colors outline-none hover:border-ring/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-60 [&_option]:text-foreground [&:has(option[value='']:checked)]:text-muted-foreground"
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </span>
  );
}
