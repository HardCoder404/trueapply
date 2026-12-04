import "server-only";

import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { after } from "next/server";

import { getDb } from "@/db";
import { users } from "@/db/schema";

import type { User } from "./types";

// The address the person signs in with right now. It is changed in Clerk's
// account window, so the copy stored at onboarding can fall behind; when it
// has, the stored copy is brought up to date after the response, because the
// emails about applications and invitations are sent to it. An address that
// came with a Google sign-in belongs to that Google account, so it is not
// offered for change.
export async function accountEmail(account: User) {
  const clerkUser = await currentUser();
  const primary = clerkUser?.primaryEmailAddress;
  const email = primary?.emailAddress ?? account.email;
  const emailVerified = primary
    ? primary.verification?.status === "verified"
    : account.emailVerified;
  const fromGoogle = Boolean(
    primary?.linkedTo.some((link) => link.type === "oauth_google") ||
      primary?.verification?.strategy === "from_oauth_google",
  );

  if (email !== account.email || emailVerified !== account.emailVerified) {
    after(async () => {
      try {
        await getDb()
          .update(users)
          .set({ email, emailVerified })
          .where(eq(users.id, account.id));
      } catch {
        // Another account already holds that address; keep the old copy.
      }
    });
  }
  return { email, emailVerified, fromGoogle };
}
