import "server-only";

import { currentUser } from "@clerk/nextjs/server";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

// Pages only read the Clerk user for the photo and the email status, and the
// stored account already has a copy of both. When Clerk can't be reached the
// page falls back to that copy instead of failing.
export async function clerkUserOrNull() {
  try {
    return await currentUser();
  } catch (error) {
    if (!isClerkAPIResponseError(error)) throw error;
    console.warn("Clerk user lookup failed, using the stored account", error.errors);
    return null;
  }
}
