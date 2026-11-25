import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type RevealProps = ComponentProps<"div"> & { delay?: number };

// CSS-only entrance: the content is painted immediately (good for LCP) and the
// fade runs without waiting for hydration. Respects reduced motion.
export function Reveal({ delay = 0, className, style, children, ...props }: RevealProps) {
  return (
    <div
      className={cn(
        "motion-safe:animate-in motion-safe:duration-700 motion-safe:ease-out motion-safe:fill-mode-both motion-safe:fade-in motion-safe:slide-in-from-bottom-3",
        className,
      )}
      style={{ animationDelay: `${delay}s`, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}
