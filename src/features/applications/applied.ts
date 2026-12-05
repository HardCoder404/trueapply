import "server-only";

import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { applications } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";

// Which of these jobs the signed-in seeker has already applied to, so a
// listing can say so instead of offering Apply again. Empty for visitors,
// recruiters and admins.
export async function appliedJobIds(jobIds: string[]): Promise<Set<string>> {
  if (!jobIds.length) return new Set();
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) return new Set();
  const account = await getCurrentUser();
  if (account?.role !== "seeker") return new Set();

  const rows = await getDb()
    .select({ jobId: applications.jobId })
    .from(applications)
    .where(and(eq(applications.userId, account.id), inArray(applications.jobId, jobIds)));
  return new Set(rows.map((row) => row.jobId));
}
