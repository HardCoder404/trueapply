import { cacheLife, cacheTag, revalidateTag } from "next/cache";

import { getDb } from "@/db";
import { jobs } from "@/db/schema";
import { eq } from "drizzle-orm";

export const jobTag = (slug: string) => `job:${slug}`;
export const sitemapTag = "jobs:sitemap";

// Public job detail, cached per slug. Publish, edit, close and expiry all call
// revalidateJobCache so a reader never sees a stale listing.
export async function getCachedJob(slug: string) {
  "use cache";
  cacheTag(jobTag(slug));
  cacheLife("hours");

  const job = await getDb().query.jobs.findFirst({
    where: eq(jobs.slug, slug),
    with: { company: true },
  });
  if (!job || job.status !== "open") return null;
  return job;
}

export async function getCachedJobSlugs() {
  "use cache";
  cacheTag(sitemapTag);
  cacheLife("hours");

  return getDb().query.jobs.findMany({
    where: eq(jobs.status, "open"),
    columns: { slug: true, updatedAt: true, deadline: true },
  });
}

export function revalidateJobCache(slug: string) {
  revalidateTag(jobTag(slug), "max");
  revalidateTag(sitemapTag, "max");
}
