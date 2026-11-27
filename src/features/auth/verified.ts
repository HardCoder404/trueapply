// The blue tick beside a person's name means two things were checked: the
// email was confirmed with Clerk and at least one skill was proven in a graded
// challenge. Every page that shows the tick decides through this one rule.
export const verifiedTitle =
  "Verified: confirmed email and at least one skill proven in a graded challenge";

export function isVerifiedPerson(emailVerified: boolean, verifiedSkills: number) {
  return emailVerified && verifiedSkills > 0;
}
