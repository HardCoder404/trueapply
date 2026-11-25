import { cacheLife, cacheTag, revalidateTag } from "next/cache";

import { getPortfolio } from "./queries";

const portfolioTag = (handle: string) => `portfolio:${handle}`;

// Public portfolio pages are read far more often than they change, so the
// page is served from the cache and only refreshed when a score or the
// profile is saved.
export async function getCachedPortfolio(handle: string) {
  "use cache";
  cacheTag(portfolioTag(handle));
  cacheLife("hours");
  return getPortfolio(handle);
}

export function revalidatePortfolio(handle: string | null | undefined) {
  if (handle) revalidateTag(portfolioTag(handle), "max");
}
