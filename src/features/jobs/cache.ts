import { cacheLife, cacheTag, revalidateTag } from "next/cache";

import { getDb } from "@/db";
import { jobs } from "@/db/schema";
import { eq } from "drizzle-orm";

import { companyResponseStats } from "@/features/applications/queries";

import { countByCategory } from "./categories";
import { listOpenJobDocs, listOpenJobs } from "./queries";
import type { JobFilters } from "./schemas";
import { buildVocabulary } from "./suggest";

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

  const [board, summaries] = await Promise.all([listOpenJobs({}), listOpenJobDocs()]);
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

// Titles, skills, categories and locations of the open roles, with counts,
// for the search suggestions. Shares the board tag so a publish or close
// shows up in the typeahead at the same moment it shows up on the board.
export async function getCachedVocabulary() {
  "use cache";
  cacheTag(boardTag);
  cacheLife("minutes");

  return buildVocabulary(await listOpenJobDocs());
}

// Expired at once rather than served stale while it refreshes: a role a
// recruiter just published, or a candidate just applied to, has to show on
// the very next load, not the one after.
const now = { expire: 0 };

export function revalidateBoard() {
  revalidateTag(boardTag, now);
}

export function revalidateJobCache(slug: string) {
  revalidateTag(jobTag(slug), now);
  revalidateTag(sitemapTag, "max");
  revalidateBoard();
}
