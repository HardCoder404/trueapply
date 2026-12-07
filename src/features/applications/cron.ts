import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { applications, companies, users } from "@/db/schema";

// Helpers for the nudge cron. They live outside the "use server" actions file
// so they are never exposed as callable server actions.
export async function markNudged(ids: string[]) {
  if (!ids.length) return;
  await getDb()
    .update(applications)
    .set({ nudgedAt: new Date() })
    .where(inArray(applications.id, ids));
}

export async function recruiterForCompany(companyId: string) {
  const company = await getDb().query.companies.findFirst({
    where: and(eq(companies.id, companyId)),
  });
  if (!company) return null;
  return getDb().query.users.findFirst({ where: eq(users.id, company.userId) });
}
