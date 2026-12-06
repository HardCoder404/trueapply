import "server-only";

import { createClerkClient } from "@clerk/nextjs/server";
import { cacheLife, cacheTag } from "next/cache";

// Made from the key alone: the request-bound client reads headers, which a
// cached function may not.
const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const photoTag = (clerkId: string) => `photo:${clerkId}`;

// The photo someone uploaded to their account, for their public pages. Clerk
// hands out a generated avatar when nobody uploaded one; the initial reads
// better than that, so that counts as no photo.
export async function accountPhoto(clerkId: string): Promise<string | null> {
  "use cache";
  cacheTag(photoTag(clerkId));
  // Photos are changed in Clerk's own account screen, which tells this app
  // nothing, so a new one shows within minutes rather than at once.
  cacheLife("minutes");
  try {
    const user = await clerk.users.getUser(clerkId);
    return user.hasImage ? user.imageUrl : null;
  } catch {
    return null;
  }
}
