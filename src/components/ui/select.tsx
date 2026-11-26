import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Native select styled like Input: a pill with the same border, focus ring and height.
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-11 rounded-full border border-input bg-card px-4 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
