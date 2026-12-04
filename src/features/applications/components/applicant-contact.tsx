import { ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";

import type { SeekerProfile } from "@/features/auth/types";
import { VerifiedText } from "@/components/verified-text";
import { formatLakhs } from "@/lib/format";
import { phoneDigits } from "@/lib/phone";
import { cn } from "@/lib/utils";

const link =
  "tap-target inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline";

// What a candidate shares only with companies whose role they applied to or
// whose challenge they took: the resume, a phone number (and WhatsApp on it
// when they said so), their email when they chose to share it, and
// their current and expected CTC. Renders nothing when they shared none of it.
export function ApplicantContact({
  email,
  profile,
  className,
}: {
  email: string;
  profile: Pick<
    SeekerProfile,
    | "resumeUrl"
    | "phone"
    | "phoneVerifiedAt"
    | "whatsapp"
    | "shareEmail"
    | "currentCtc"
    | "expectedCtc"
  > | null;
  className?: string;
}) {
  if (!profile) return null;
  const digits = profile.phone ? phoneDigits(profile.phone) : "";
  const items = [
    profile.resumeUrl && (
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
    ),
    profile.phone && (
      <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
        <a href={`tel:${digits}`} className={link}>
          <Phone className="size-3.5" aria-hidden />
          {profile.phone}
        </a>
        {profile.phoneVerifiedAt && <VerifiedText />}
      </span>
    ),
    profile.phone && profile.whatsapp && (
      <a
        href={`https://wa.me/${digits.replace("+", "")}`}
        target="_blank"
        rel="noopener noreferrer"
        className={link}
      >
        <MessageCircle className="size-3.5" aria-hidden />
        WhatsApp
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    ),
    profile.shareEmail && (
      <a href={`mailto:${email}`} className={link}>
        <Mail className="size-3.5" aria-hidden />
        {email}
      </a>
    ),
    profile.currentCtc && <>Current CTC {formatLakhs(profile.currentCtc)}</>,
    profile.expectedCtc && <>Expected CTC {formatLakhs(profile.expectedCtc)}</>,
  ].filter(Boolean);
  if (!items.length) return null;

  return (
    <ul
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground",
        className,
      )}
    >
      {items.map((item, index) => (
        <li key={index} className="min-w-0 [overflow-wrap:anywhere]">
          {item}
        </li>
      ))}
    </ul>
  );
}
