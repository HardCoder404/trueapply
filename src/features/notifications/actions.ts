"use server";

import { z } from "zod";

import { getCurrentUser } from "@/features/auth/queries";

import { markRead } from "./queries";

export async function markNotificationRead(id: string) {
  const account = await getCurrentUser();
  const parsed = z.uuid().safeParse(id);
  if (!account || !parsed.success) return;
  await markRead(account.id, parsed.data);
}

export async function markAllNotificationsRead() {
  const account = await getCurrentUser();
  if (!account) return;
  await markRead(account.id);
}
