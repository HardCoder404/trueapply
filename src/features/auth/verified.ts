import { seekerCompletion, type CompletionProfile } from "./profile-completion";

// The blue tick beside a person's name means three things were checked: the
// email was confirmed with Clerk, every part of the profile is filled in and
// at least one skill was proven in a graded challenge. Every page that shows
// the tick decides through this one rule.
export const verifiedTitle =
  "Verified: confirmed email, a complete profile and at least one skill proven in a graded challenge";

export type VerificationGap = {
  kind: "profile" | "skill" | "email";
  label: string;
};

// What still stands between a person and the tick, most fixable first.
export function verificationGaps(
  emailVerified: boolean,
  verifiedSkills: number,
  profile: CompletionProfile | null,
): VerificationGap[] {
  const { percent } = seekerCompletion(profile);
  const gaps: VerificationGap[] = [];
  if (percent < 100)
    gaps.push({ kind: "profile", label: `finish your profile (${percent}% done)` });
  if (verifiedSkills === 0)
    gaps.push({ kind: "skill", label: "prove one skill in a graded challenge" });
  if (!emailVerified) gaps.push({ kind: "email", label: "confirm your email" });
  return gaps;
}

export function isVerifiedPerson(
  emailVerified: boolean,
  verifiedSkills: number,
  profile: CompletionProfile | null,
) {
  return verificationGaps(emailVerified, verifiedSkills, profile).length === 0;
}
