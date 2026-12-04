import "server-only";

import { and, eq, isNotNull, ne, sql } from "drizzle-orm";

import { getDb } from "@/db";
import { seekerProfiles, users } from "@/db/schema";

import { wantsEmail, type SeekerEmailKind } from "./notifications";

// Where to write to a seeker about this kind of news, or null when they
// switched those emails off or the account is gone.
export async function seekerInbox(userId: string, kind: SeekerEmailKind) {
  const seeker = await getDb().query.users.findFirst({
    where: eq(users.id, userId),
    columns: { email: true, name: true },
    with: { seekerProfile: { columns: { emailUpdates: true, emailInvites: true } } },
  });
  return seeker && wantsEmail(seeker.seekerProfile, kind) ? seeker : null;
}

// Whether someone else already proved this number, given as + and digits.
// Numbers are stored the way they were typed, so they are compared without
// their spaces, dashes and brackets.
export async function numberTaken(digits: string, userId: string) {
  const [row] = await getDb()
    .select({ userId: seekerProfiles.userId })
    .from(seekerProfiles)
    .where(
      and(
        isNotNull(seekerProfiles.phoneVerifiedAt),
        ne(seekerProfiles.userId, userId),
        sql`regexp_replace(${seekerProfiles.phone}, '[^0-9+]', '', 'g') = ${digits}`,
      ),
    )
    .limit(1);
  return Boolean(row);
}
