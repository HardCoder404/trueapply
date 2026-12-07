import { and, asc, count, desc, eq, gt, inArray, ne } from "drizzle-orm";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";

import { getDb } from "@/db";
import { applications, companies, jobs, users } from "@/db/schema";
import { companyResponseStats } from "@/features/applications/queries";

export const companyTag = (slug: string) => `company:${slug}`;

export function revalidateCompanyPage(slug: string) {
  // At once, like the board: a role published a moment ago belongs on the page.
  revalidateTag(companyTag(slug), { expire: 0 });
}

// Everything the public company page shows, in one cached read. Saving the
// profile, an image, a teammate's name, and every role published or closed
// call revalidateCompanyPage.
export async function getCompanyPage(slug: string) {
  "use cache";
  cacheTag(companyTag(slug));
  cacheLife("hours");

  const db = getDb();
  const company = await db.query.companies.findFirst({ where: eq(companies.slug, slug) });
  if (!company) return null;

  const now = new Date();
  const [roles, team, posted, hired, stats] = await Promise.all([
    db
      .select({
        id: jobs.id,
        slug: jobs.slug,
        title: jobs.title,
        location: jobs.location,
        workplace: jobs.workplace,
        employmentType: jobs.employmentType,
        experienceMin: jobs.experienceMin,
        experienceMax: jobs.experienceMax,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        department: jobs.department,
        realityScore: jobs.realityScore,
        deadline: jobs.deadline,
        publishedAt: jobs.publishedAt,
      })
      .from(jobs)
      .where(
        and(
          eq(jobs.companyId, company.id),
          eq(jobs.status, "open"),
          gt(jobs.deadline, now),
        ),
      )
      .orderBy(desc(jobs.publishedAt)),
    db
      .select({ id: users.id, name: users.name, jobTitle: users.jobTitle })
      .from(users)
      .where(eq(users.companyId, company.id))
      .orderBy(asc(users.createdAt)),
    db
      .select({ total: count() })
      .from(jobs)
      .where(and(eq(jobs.companyId, company.id), ne(jobs.status, "draft"))),
    db
      .select({ total: count() })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(
        and(eq(jobs.companyId, company.id), inArray(applications.status, ["hired"])),
      ),
    companyResponseStats([company.id]),
  ]);

  const scores = roles
    .map((role) => role.realityScore)
    .filter((s): s is number => s != null);
  return {
    company,
    roles,
    team,
    record: {
      rolesPosted: posted[0]?.total ?? 0,
      hires: hired[0]?.total ?? 0,
      responseRate: stats.get(company.id)?.responseRate ?? null,
      slowResponder: stats.get(company.id)?.slowResponder ?? false,
      meanReality: scores.length
        ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
        : null,
    },
  };
}

export type CompanyPageData = NonNullable<Awaited<ReturnType<typeof getCompanyPage>>>;
