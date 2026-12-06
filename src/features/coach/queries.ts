import { cache } from "react";
import { and, asc, count, desc, eq, gte } from "drizzle-orm";

import { getDb } from "@/db";
import { applications, coachConversations, coachMessages, jobs } from "@/db/schema";

export const dailyMessageLimit = 40;

export async function listConversations(userId: string) {
  return getDb().query.coachConversations.findMany({
    where: eq(coachConversations.userId, userId),
    orderBy: [desc(coachConversations.updatedAt)],
    limit: 30,
  });
}

export const getConversation = cache(async (id: string, userId: string) => {
  const conversation = await getDb().query.coachConversations.findFirst({
    where: and(eq(coachConversations.id, id), eq(coachConversations.userId, userId)),
    with: { messages: { orderBy: [asc(coachMessages.createdAt)] } },
  });
  return conversation ?? null;
});

export async function countMessagesToday(userId: string) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(coachMessages)
    .innerJoin(
      coachConversations,
      eq(coachMessages.conversationId, coachConversations.id),
    )
    .where(
      and(
        eq(coachConversations.userId, userId),
        eq(coachMessages.role, "user"),
        gte(coachMessages.createdAt, since),
      ),
    );
  return total;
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
