import "server-only";

import { domainPattern } from "./background";

export type OrgKind = "company" | "school";
export type OrgMatch = { name: string; domain: string | null };

const schoolWords =
  /universit|college|institut|school|academy|vidyalaya|vidyapeeth|\biit\b|\bnit\b|\biiit\b|\biim\b|\.edu\b|\.ac\./i;

async function getJson(url: string): Promise<unknown> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 86_400 },
    });
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

// Clearbit's free autocomplete knows most companies and many colleges by
// name and website.
async function clearbit(query: string): Promise<OrgMatch[]> {
  const rows = await getJson(
    `https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(query)}`,
  );
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row: { name?: unknown; domain?: unknown }) =>
    typeof row.name === "string" && row.name.trim()
      ? [
          {
            name: row.name.trim(),
            domain: typeof row.domain === "string" ? row.domain : null,
          },
        ]
      : [],
  );
}

// The Hipo list of universities, which only serves plain http.
async function universities(query: string): Promise<OrgMatch[]> {
  const rows = await getJson(
    `http://universities.hipolabs.com/search?name=${encodeURIComponent(query)}`,
  );
  if (!Array.isArray(rows)) return [];
  return rows
    .sort(
      (a: { country?: string }, b: { country?: string }) =>
        Number(b.country === "India") - Number(a.country === "India"),
    )
    .flatMap((row: { name?: unknown; domains?: unknown }) =>
      typeof row.name === "string"
        ? [
            {
              name: row.name,
              domain:
                Array.isArray(row.domains) && typeof row.domains[0] === "string"
                  ? row.domains[0]
                  : null,
            },
          ]
        : [],
    );
}

export async function searchOrgs(kind: OrgKind, query: string): Promise<OrgMatch[]> {
  const [named, listed] = await Promise.all([
    clearbit(query),
    kind === "school" ? universities(query) : [],
  ]);
  const found =
    kind === "school"
      ? [
          ...listed,
          ...named.filter((org) => schoolWords.test(`${org.name} ${org.domain}`)),
        ]
      : named;
  const seen = new Set<string>();
  return found
    .map((org) => ({
      name: org.name.slice(0, 120),
      domain:
        org.domain && domainPattern.test(org.domain.toLowerCase())
          ? org.domain.toLowerCase()
          : null,
    }))
    .filter((org) => {
      const key = org.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 7);
}
