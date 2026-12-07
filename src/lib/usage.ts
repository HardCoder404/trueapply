import "server-only";

import { and, count, eq, gte } from "drizzle-orm";

import { getDb } from "@/db";
import { usageEvents } from "@/db/schema";

// How many of each model-backed action one person may ask for in 24 hours.
// The model's free tier is shared by everyone, so one account looping a
// button must not use it up for the rest.
export const dailyAllowance = {
  writer: 20, // writing or rewriting a role's challenges, scoring a role
  grading: 15, // grading retries and fetching explain-round questions
  ranking: 20, // ranking the talent pool for a role
  coach: 40, // coach messages
} as const;

export type Allowance = keyof typeof dailyAllowance;

const day = 86_400_000;

export async function usedToday(userId: string, action: Allowance) {
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.userId, userId),
        eq(usageEvents.action, action),
        gte(usageEvents.createdAt, new Date(Date.now() - day)),
      ),
    );
  return total;
}

// Records one use and says whether it was within the allowance. Recording
// first and counting after means two requests at the same moment cannot both
// slip past the last free slot.
export async function takeAllowance(userId: string, action: Allowance) {
  const db = getDb();
  const [row] = await db
    .insert(usageEvents)
    .values({ userId, action })
    .returning({ id: usageEvents.id });
  if ((await usedToday(userId, action)) <= dailyAllowance[action]) return true;
  await db.delete(usageEvents).where(eq(usageEvents.id, row.id));
  return false;
}

const limitNames: Record<Allowance, string> = {
  writer: "challenge writes",
  grading: "grading requests",
  ranking: "rankings",
  coach: "coach messages",
};

export function limitMessage(action: Allowance) {
  return `You have used today's ${dailyAllowance[action]} ${limitNames[action]}. Try again tomorrow.`;
}
