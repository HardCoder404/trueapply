import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { users } from "@/db/schema";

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
