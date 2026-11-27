type EmailPreferences = { emailUpdates: boolean; emailInvites: boolean };

// The two kinds of email a seeker can switch off: news on their applications
// (a stage change, a live round request) and invitations from the talent pool.
export type SeekerEmailKind = "updates" | "invites";

// Someone who never saved a preference gets every email.
export function wantsEmail(
  preferences: EmailPreferences | null | undefined,
  kind: SeekerEmailKind,
) {
  if (!preferences) return true;
  return kind === "updates" ? preferences.emailUpdates : preferences.emailInvites;
}
