import { cache } from "react";
import { and, asc, count, desc, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { dailyAllowance, usedToday } from "@/lib/usage";
import { applications, coachConversations, coachMessages, jobs } from "@/db/schema";
import { isUuid } from "@/lib/uuid";

export const dailyMessageLimit = dailyAllowance.coach;

export async function listConversations(userId: string) {
  return getDb().query.coachConversations.findMany({
    where: eq(coachConversations.userId, userId),
    orderBy: [desc(coachConversations.updatedAt)],
    limit: 30,
  });
}

export const getConversation = cache(async (id: string, userId: string) => {
  if (!isUuid(id)) return null;
  const conversation = await getDb().query.coachConversations.findFirst({
    where: and(eq(coachConversations.id, id), eq(coachConversations.userId, userId)),
    with: { messages: { orderBy: [asc(coachMessages.createdAt)] } },
  });
  return conversation ?? null;
});

// Counted from the usage log, which deleting a conversation does not touch.
export function countMessagesToday(userId: string) {
  return usedToday(userId, "coach");
}

// What the coach has to work with, shown beside the chat.
export async function countOpenRoles() {
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(jobs)
    .where(eq(jobs.status, "open"));
  return total;
}

// The seeker's applications, newest first, for questions about their own search.
export async function listApplicationsForCoach(userId: string) {
  const rows = await getDb().query.applications.findMany({
    where: eq(applications.userId, userId),
    columns: { status: true },
    with: {
      job: { columns: { title: true }, with: { company: { columns: { name: true } } } },
    },
    orderBy: [desc(applications.updatedAt)],
    limit: 20,
  });
  return rows.map((row) => ({
    title: row.job.title,
    company: row.job.company.name,
    stage: row.status,
  }));
}
