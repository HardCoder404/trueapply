import Link from "next/link";
import type { ReactNode } from "react";

// A round avatar slot with the profile-completion percentage drawn as a
// gradient ring around it. Made for the dark header band; links to settings.
export function CompletionRing({
  percent,
  href,
  label,
  children,
}: {
  percent: number;
  href: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="relative grid size-16 shrink-0 place-items-center rounded-full transition-transform hover:scale-105 sm:size-20"
    >
      <svg
        aria-hidden
        viewBox="0 0 36 36"
        className="absolute inset-0 size-full -rotate-90"
      >
        <defs>
          <linearGradient id="completion-ring" x1="0" x2="1">
            <stop offset="0" stopColor="#6f8cff" />
            <stop offset="1" stopColor="#ff8fcf" />
          </linearGradient>
        </defs>
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          strokeWidth="2.5"
          className="stroke-white/15"
        />
        {/* A round cap would leave a dot at 0%. */}
        {percent > 0 && (
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            stroke="url(#completion-ring)"
            pathLength={100}
            strokeDasharray={`${percent} 100`}
          />
        )}
      </svg>
      {children}
    </Link>
  );
}
