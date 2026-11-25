import Link from "next/link";

import { siteConfig } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${siteConfig.name} home`}
      className={cn(
        "inline-flex items-center py-2.5 text-[1.4rem] leading-none font-bold tracking-tight",
        className,
      )}
    >
      .{siteConfig.name}
    </Link>
  );
}
