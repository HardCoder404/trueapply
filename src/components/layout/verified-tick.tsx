import Link from "next/link";

import { verifiedTitle, type VerificationGap } from "@/features/auth/verified";
import { cn } from "@/lib/utils";

// The familiar verified badge: a scalloped blue seal with a white tick. The
// seal outline is the one lucide ships as badge-check, filled instead of
// stroked.
export function VerifiedTick({
  title = verifiedTitle,
  className,
}: {
  title?: string;
  className?: string;
}) {
  return (
    <span title={title} className={cn("inline-grid shrink-0", className)}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-full">
        <path
          d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
          fill="#1d9bf0"
        />
        <path
          d="m16 9-5.5 5.5L8 12"
          fill="none"
          stroke="#fff"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="sr-only">Verified</span>
    </span>
  );
}

// Shown to a person on their own pages in place of the tick, until they earn
// it. It says what is left and links to the first thing to do.
export function NotVerifiedYet({
  gaps,
  href,
  className,
}: {
  gaps: VerificationGap[];
  href: string;
  className?: string;
}) {
  const text = `Not verified yet. Still to do: ${gaps.map((gap) => gap.label).join(", ")}.`;
  return (
    <Link
      href={href}
      title={text}
      className={cn(
        "tap-target inline-grid shrink-0 rounded-full transition-transform hover:scale-110",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="size-full">
        <circle cx="12" cy="12" r="11" fill="#f5a524" />
        <path d="M12 6.5v7" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
        <circle cx="12" cy="17.4" r="1.6" fill="#fff" />
      </svg>
      <span className="sr-only">{text}</span>
    </Link>
  );
}
