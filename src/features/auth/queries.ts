import { cache } from "react";
import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getDb } from "@/db";
import { users } from "@/db/schema";
import type { UserRole } from "@/lib/constants";

export function dashboardPath(role: UserRole) {
  return `/${role}/dashboard` as const;
}

const userTag = (clerkId: string) => `user:${clerkId}`;

// Every signed-in request used to start with this round trip. The row only
// changes through our own actions, which call revalidateUser, so serving it
// from the cache for a few minutes is safe.
async function loadUser(clerkId: string) {
  "use cache";
  cacheTag(userTag(clerkId));
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });

  const user = await getDb().query.users.findFirst({
    where: eq(users.clerkId, clerkId),
    with: { seekerProfile: true, company: true },
  });
  return user ?? null;
}

export const getCurrentUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;
  return loadUser(userId);
});

export function revalidateUser(clerkId: string) {
  revalidateTag(userTag(clerkId), "max");
}

export async function requireAccount() {
  const { isAuthenticated, redirectToSignIn } = await auth();
  if (!isAuthenticated) redirectToSignIn();

  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");

  return user;
}

export async function requireRole(role: UserRole) {
  const user = await requireAccount();
  if (user.role !== role) redirect(dashboardPath(user.role));
  return user;
}
