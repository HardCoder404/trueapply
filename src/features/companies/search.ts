import "server-only";

import { ilike, inArray, or } from "drizzle-orm";

import { getDb } from "@/db";
import { companies } from "@/db/schema";
import { searchOrgs } from "@/features/settings/org-search";

export type CompanyMatch = {
  name: string;
  domain: string | null;
  // Set when the company already has a page here: a recruiter from it joins
  // that team instead of creating a second copy.
  member: { slug: string | null; verified: boolean } | null;
};

// Companies already on TrueApply first, then the rest of the world from the
// org search, one entry per domain.
export async function searchCompanies(query: string): Promise<CompanyMatch[]> {
  const pattern = `%${query.replace(/[%_\\]/g, "\\$&")}%`;
  const [ours, world] = await Promise.all([
    getDb()
      .select({
        name: companies.name,
        domain: companies.domain,
        slug: companies.slug,
        verified: companies.verified,
      })
      .from(companies)
      .where(or(ilike(companies.name, pattern), ilike(companies.domain, pattern)))
      .limit(4),
    searchOrgs("company", query),
  ]);

  // An outside match whose domain is already here is the same company.
  const worldDomains = world.flatMap((org) => (org.domain ? [org.domain] : []));
  const known = worldDomains.length
    ? await getDb()
        .select({
          name: companies.name,
          domain: companies.domain,
          slug: companies.slug,
          verified: companies.verified,
        })
        .from(companies)
        .where(inArray(companies.domain, worldDomains))
    : [];

  const here = [...ours, ...known];
  const seen = new Set<string>();
  const matches: CompanyMatch[] = [];
  for (const row of here) {
    const key = row.domain ?? row.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push({
      name: row.name,
      domain: row.domain,
      member: { slug: row.slug, verified: row.verified },
    });
  }
  for (const org of world) {
    const key = org.domain ?? org.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push({ ...org, member: null });
  }
  return matches.slice(0, 7);
}
