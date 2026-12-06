import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// One grey placeholder. Give it the size of what it stands in for: an avatar
// its avatar size, a button its button size, a chart its chart.
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block bone rounded-full", className)} />;
}

// Line heights of the text sizes, so a line of placeholder takes exactly the
// room the line of text will.
const lineHeights = {
  xs: "h-4",
  sm: "h-5",
  base: "h-6",
  lg: "h-7",
  xl: "h-7",
  "2xl": "h-8",
  "3xl": "h-9",
  "4xl": "h-10",
} as const;

// A line of text: the box is the line's height, the grey bar inside it the
// height of the letters. Set the width with className (w-40, w-3/4).
export function Line({
  size = "sm",
  className,
  box,
}: {
  size?: keyof typeof lineHeights;
  className?: string;
  // Classes for the line box itself, such as a margin or a leading override.
  box?: string;
}) {
  return (
    <span aria-hidden className={cn("flex items-center", lineHeights[size], box)}>
      <span className={cn("block h-[60%] w-full bone rounded-full", className)} />
    </span>
  );
}

// The outline of a page while its data loads. Screen readers hear one
// "Loading" instead of a run of empty shapes.
export function Loading({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}
