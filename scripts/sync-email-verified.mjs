// Copies each account's "primary email confirmed" status from Clerk into
// users.email_verified. New accounts get it at onboarding and the seeker
// overview keeps it current; run this once after the 0010 migration, or any
// time the two drift:
//
//   node --env-file=.env scripts/sync-email-verified.mjs

import { createClerkClient } from "@clerk/backend";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const rows = await sql`select id, clerk_id, email_verified from users`;
let changed = 0;
let missing = 0;

for (const row of rows) {
  let clerkUser;
  try {
    clerkUser = await clerk.users.getUser(row.clerk_id);
  } catch {
    missing += 1;
    continue;
  }
  const verified = clerkUser.primaryEmailAddress?.verification?.status === "verified";
  if (verified !== row.email_verified) {
    await sql`update users set email_verified = ${verified} where id = ${row.id}`;
    changed += 1;
  }
}

console.log(
  `${rows.length} accounts checked, ${changed} updated, ${missing} not found in Clerk`,
);
