import { ExternalLink, Phone } from "lucide-react";

import type { SeekerProfile } from "@/features/auth/types";
import { formatLakhs } from "@/lib/format";
import { cn } from "@/lib/utils";

const link =
  "tap-target inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline";

// What a candidate shares only with companies whose role they applied to or
// whose challenge they took: the resume, a phone number and the pay they
// expect. Renders nothing when they shared none of it.
export function ApplicantContact({
  profile,
  className,
}: {
  profile: Pick<SeekerProfile, "resumeUrl" | "phone" | "expectedLakhs"> | null;
  className?: string;
}) {
  if (!profile?.resumeUrl && !profile?.phone && !profile?.expectedLakhs) return null;

  return (
    <ul
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      {profile.resumeUrl && (
        <li>
          <a
            href={profile.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={link}
          >
            Resume
            <ExternalLink className="size-3.5" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      )}
      {profile.phone && (
        <li>
          <a href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`} className={link}>
            <Phone className="size-3.5" aria-hidden />
            {profile.phone}
          </a>
        </li>
      )}
      {profile.expectedLakhs && (
        <li>Expects {formatLakhs(profile.expectedLakhs * 100_000)} a year</li>
      )}
    </ul>
  );
}
