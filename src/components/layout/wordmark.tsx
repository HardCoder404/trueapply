import Link from "next/link";

import { siteConfig } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      data-wordmark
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
