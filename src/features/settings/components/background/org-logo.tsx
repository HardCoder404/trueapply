"use client";

import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

// The organisation's own logo when its website is known and has one;
// otherwise whatever stands in for it (an initial, a cap).
export function OrgLogo({
  domain,
  className,
  children,
}: {
  domain?: string | null;
  className?: string;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!domain || failed === domain) return children;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-white",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a same-origin proxy, already sized */}
      <img
        // An image that failed before the page came alive never fires onError,
        // so check it once on mount too.
        ref={(image) => {
          if (image?.complete && image.naturalWidth === 0) setFailed(domain);
        }}
        src={`/api/org-logo/${domain}`}
        alt=""
        className="size-[62%] object-contain"
        onError={() => setFailed(domain)}
      />
    </span>
  );
}
