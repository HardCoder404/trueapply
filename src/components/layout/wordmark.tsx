"use client";

import Link from "next/link";
import type { MouseEvent } from "react";

import { siteConfig } from "@/lib/constants";
import { cn } from "@/lib/utils";

// On the home page the logo scrolls back to the top instead of reloading
// the same page; everywhere else it is a normal link home.
function backToTop(event: MouseEvent<HTMLAnchorElement>) {
  if (window.location.pathname !== "/") return;
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    event.button !== 0
  )
    return;
  event.preventDefault();
  if (window.location.hash) window.history.replaceState(window.history.state, "", "/");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      data-wordmark
      onClick={backToTop}
      className={cn(
        "inline-flex items-baseline py-2.5 text-[1.3rem] leading-none font-bold tracking-tight",
        className,
      )}
    >
      <span
        aria-hidden="true"
        data-wordmark-dot
        className="mr-[0.045em] inline-block size-[0.2em] shrink-0 rounded-full bg-primary"
      />
      {siteConfig.name}
    </Link>
  );
}
