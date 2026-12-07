import "server-only";

import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { getDb } from "@/db";
import { notifications } from "@/db/schema";

export const notificationLimit = 30;

export function listNotifications(userId: string) {
  return getDb()
    .select({
      id: notifications.id,
      kind: notifications.kind,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(notificationLimit);
}

// What the live stream watches: a new row moves `latest`, reading one moves
// `unread`, so either change reaches every open tab.
export async function notificationVersion(userId: string) {
  const [row] = await getDb()
    .select({
      latest: sql<string | null>`max(${notifications.createdAt})`,
      unread:
        sql<number>`count(*) filter (where ${notifications.readAt} is null)`.mapWith(
          Number,
        ),
    })
    .from(notifications)
    .where(eq(notifications.userId, userId));
  const latest = row?.latest ? new Date(row.latest).getTime() : 0;
  return { latest, unread: row?.unread ?? 0 };
}

export async function markRead(userId: string, id?: string) {
  await getDb()
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, userId),
        isNull(notifications.readAt),
        id ? eq(notifications.id, id) : undefined,
      ),
    );
}
