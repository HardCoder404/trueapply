import { cache } from "react";
import {
  and,
  arrayOverlaps,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  or,
  sql,
} from "drizzle-orm";

import { getDb } from "@/db";
import { companies, jobs } from "@/db/schema";
import { companyResponseStats } from "@/features/applications/queries";
import { realityThresholds } from "@/lib/constants";
import { lakhsToInr } from "@/lib/format";

import { categoryMatchers } from "./categories";
import type { CompanyHistory } from "./reality-score";
import type { JobFilters } from "./schemas";
import { isUuid } from "@/lib/uuid";

export const pageSize = 20;

function openJobConditions() {
  return [eq(jobs.status, "open"), gt(jobs.deadline, new Date())];
}

function orderFor(sort: JobFilters["sort"]) {
  const strongest = sql`${jobs.realityScore} desc nulls last`;
  if (sort === "new") return [desc(jobs.publishedAt), strongest];
  if (sort === "salary") return [desc(jobs.salaryMax), strongest];
  if (sort === "closing") return [asc(jobs.deadline), strongest];
  return [strongest, desc(jobs.publishedAt)];
}

export async function listOpenJobs(filters: JobFilters) {
  const db = getDb();
  const conditions = openJobConditions();

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const skillText = sql`array_to_string(${jobs.skills}, ' ')`;
    // A category's own term ("frontend") means the category: its keywords as
    // words in the title or skills, the way the category grid counts them,
    // never a passing mention in a description.
    const category = categoryMatchers.find((m) => m.q === filters.q!.toLowerCase());
    conditions.push(
      category
        ? or(
            ilike(jobs.title, pattern),
            sql`${skillText} ilike ${pattern}`,
            sql`(${jobs.title} || ' ' || ${skillText}) ~* ${category.sqlPattern}`,
          )!
        : or(
            ilike(jobs.title, pattern),
            ilike(jobs.description, pattern),
            sql`${skillText} ilike ${pattern}`,
          )!,
    );
  }
  if (filters.location) conditions.push(ilike(jobs.location, `%${filters.location}%`));
  if (filters.remote) conditions.push(eq(jobs.remote, true));
  if (filters.min) conditions.push(gte(jobs.salaryMax, lakhsToInr(filters.min)));
  if (filters.skill) conditions.push(arrayOverlaps(jobs.skills, [filters.skill]));
  if (filters.score) {
    const floor =
      filters.score === "verified"
        ? realityThresholds.verified
        : realityThresholds.likelyReal;
    conditions.push(gte(jobs.realityScore, floor));
  }
  if (filters.posted) {
    const since = new Date(Date.now() - Number(filters.posted) * 86_400_000);
    conditions.push(gte(jobs.publishedAt, since));
  }
  if (filters.size || filters.verified) {
    const companyRules = [];
    if (filters.size) companyRules.push(eq(companies.size, filters.size));
    if (filters.verified) companyRules.push(eq(companies.verified, true));
    conditions.push(
      inArray(
        jobs.companyId,
        db
          .select({ id: companies.id })
          .from(companies)
          .where(and(...companyRules)),
      ),
    );
  }

  const where = and(...conditions);
  const page = filters.page ?? 1;

  const [rows, [{ total }]] = await Promise.all([
    db.query.jobs.findMany({
      where,
      with: { company: true },
      orderBy: orderFor(filters.sort),
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    db.select({ total: count() }).from(jobs).where(where),
  ]);

  return { jobs: rows, total, page, pages: Math.max(1, Math.ceil(total / pageSize)) };
}

// Text of every open role, for the landing-page category counts and the
// search suggestions vocabulary.
export async function listOpenJobDocs() {
  return getDb()
    .select({
      title: jobs.title,
      description: jobs.description,
      skills: jobs.skills,
      location: jobs.location,
    })
    .from(jobs)
    .where(and(...openJobConditions()));
}

export const getOpenJobBySlug = cache(async (slug: string) => {
  const job = await getDb().query.jobs.findFirst({
    where: and(eq(jobs.slug, slug), ...openJobConditions()),
    with: { company: true },
  });
  return job ?? null;
});

export async function listCompanyJobs(companyId: string) {
  return getDb().query.jobs.findMany({
    where: eq(jobs.companyId, companyId),
    orderBy: [desc(jobs.updatedAt)],
  });
}

export const getCompanyJob = cache(async (id: string, companyId: string) => {
  if (!isUuid(id)) return null;
  const job = await getDb().query.jobs.findFirst({
    where: and(eq(jobs.id, id), eq(jobs.companyId, companyId)),
  });
  return job ?? null;
});

export async function countRecentJobs(companyId: string, since: Date) {
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(jobs)
    .where(and(eq(jobs.companyId, companyId), gt(jobs.createdAt, since)));
  return total;
}

export async function companyHistory(
  companyId: string,
  verified: boolean,
): Promise<CompanyHistory> {
  const stats = (await companyResponseStats([companyId])).get(companyId);
  return {
    verified,
    completedHires: stats?.completedHires ?? 0,
    responseRate: stats?.responseRate ?? null,
    slowResponder: stats?.slowResponder ?? false,
  };
}
