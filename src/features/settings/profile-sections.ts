import {
  BriefcaseBusiness,
  FileText,
  Link2,
  PenLine,
  Phone,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import type { VerificationGap } from "@/features/auth/verified";

export type ProfileSection = {
  // The id of the card on the edit form, so the profile can link straight to it.
  id: string;
  title: string;
  // A shorter name for the list beside the form, where space is tight.
  label?: string;
  icon: LucideIcon;
  // The parts of the completion check that are filled in on this card.
  parts: readonly string[];
};

// The cards of the edit form, in page order.
export const profileSections: readonly ProfileSection[] = [
  {
    id: "basics",
    title: "Basics",
    icon: UserRound,
    parts: ["Professional headline", "Current role", "Current city"],
  },
  {
    id: "skills-roles",
    title: "Skills and roles",
    icon: Sparkles,
    parts: ["Skills", "Preferred roles"],
  },
  {
    id: "work",
    title: "Experience and preferences",
    label: "Experience",
    icon: BriefcaseBusiness,
    parts: ["Experience level", "Notice period", "Work preference"],
  },
  { id: "about", title: "About", icon: PenLine, parts: ["Bio"] },
  { id: "links", title: "Links", icon: Link2, parts: [] },
  { id: "resume", title: "Resume", icon: FileText, parts: [] },
  { id: "contact", title: "Contact", icon: Phone, parts: ["Phone number"] },
];

// Parts of the completion check filled in on the profile page itself, where
// each entry is added on its own, rather than on the edit form.
export const profilePageParts: Record<string, string> = {
  Education: "/seeker/profile#education",
};

// Where on the edit form a part of the completion check is filled in.
export function sectionFor(part: string) {
  return profileSections.find((section) => section.parts.includes(part))?.id ?? "basics";
}

// Where a missing part is filled in, wherever that is.
export function partHref(part: string) {
  return profilePageParts[part] ?? `/seeker/profile/edit#${sectionFor(part)}`;
}

// Where the warning beside an unverified name sends its owner: the first
// empty part of the form, a role to take a challenge for, or the account.
export function gapHref(gap: VerificationGap, missing: readonly string[]) {
  if (gap.kind === "profile") return partHref(missing[0] ?? "Professional headline");
  if (gap.kind === "skill") return "/jobs";
  return "/seeker/settings";
}
