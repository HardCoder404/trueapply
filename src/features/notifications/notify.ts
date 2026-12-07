import "server-only";

import { and, eq, ne } from "drizzle-orm";

import { getDb } from "@/db";
import { notifications, users } from "@/db/schema";
import type { NotificationKind } from "@/lib/constants";

export type NewNotification = {
  kind: NotificationKind;
  title: string;
  body?: string | null;
  href: string;
};

// A notification is a courtesy on top of the thing that happened, so a
// failure to write one is logged and never undoes or blocks the action.
async function write(userIds: string[], notice: NewNotification) {
  if (!userIds.length) return;
  try {
    await getDb()
      .insert(notifications)
      .values(
        userIds.map((userId) => ({
          userId,
          kind: notice.kind,
          title: notice.title,
          body: notice.body ?? null,
          href: notice.href,
        })),
      );
  } catch (error) {
    console.error("notification not written", notice.kind, error);
  }
}

export function notifyUser(userId: string, notice: NewNotification) {
  return write([userId], notice);
}

// Everyone on a company's hiring team, except the person who caused it.
export async function notifyTeam(
  companyId: string,
  notice: NewNotification,
  except?: string,
) {
  const team = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(
      except
        ? and(eq(users.companyId, companyId), ne(users.id, except))
        : eq(users.companyId, companyId),
    );
  await write(
    team.map((member) => member.id),
    notice,
  );
}
