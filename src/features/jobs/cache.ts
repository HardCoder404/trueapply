import { cacheLife, cacheTag, revalidateTag } from "next/cache";

import { getDb } from "@/db";
import { jobs } from "@/db/schema";
import { eq } from "drizzle-orm";

import { companyResponseStats } from "@/features/applications/queries";

import { countByCategory } from "./categories";
import { listOpenJobSummaries, listOpenJobs } from "./queries";
import type { JobFilters } from "./schemas";

export const jobTag = (slug: string) => `job:${slug}`;
export const sitemapTag = "jobs:sitemap";
export const boardTag = "jobs:board";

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

// The public board for one filter combination: the page of roles plus each
// company's response record, in a single cached read. Publishing, closing,
// expiring, applying and every stage change call revalidateBoard.
export async function getCachedBoard(filters: JobFilters) {
  "use cache";
  cacheTag(boardTag);
  cacheLife("minutes");

  const board = await listOpenJobs(filters);
  const responses = await companyResponseStats([
    ...new Set(board.jobs.map((job) => job.companyId)),
  ]);
  return { ...board, responses: Object.fromEntries(responses) };
}

// Everything the landing page shows from the database: the three strongest
// open roles, their companies' response records and the category counts.
export async function getCachedLanding() {
  "use cache";
  cacheTag(boardTag);
  cacheLife("minutes");

  const [board, summaries] = await Promise.all([
    listOpenJobs({}),
    listOpenJobSummaries(),
  ]);
  const featured = board.jobs.slice(0, 3);
  const responses = await companyResponseStats([
    ...new Set(featured.map((job) => job.companyId)),
  ]);
  return {
    featured,
    responses: Object.fromEntries(responses),
    counts: countByCategory(summaries),
    total: board.total,
  };
}

export function revalidateBoard() {
  revalidateTag(boardTag, "max");
}

export function revalidateJobCache(slug: string) {
  revalidateTag(jobTag(slug), "max");
  revalidateTag(sitemapTag, "max");
  revalidateBoard();
}
