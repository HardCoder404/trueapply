import { categoryMatchers, inCategory, jobCategories } from "./categories";

export type SuggestField = "q" | "location";
export type SuggestionKind = "role" | "skill" | "category" | "location";

export type Suggestion = {
  label: string;
  // What goes into the search box when the row is picked.
  value: string;
  kind: SuggestionKind;
  // Open roles the board shows for that value, so a row never promises more
  // than the search behind it delivers.
  count: number;
};

type Entry = { label: string; count: number };

export type Vocabulary = {
  roles: Entry[];
  skills: Entry[];
  categories: Array<Entry & { value: string; keywords: string[]; skills: string[] }>;
  locations: Entry[];
};

export type JobDoc = {
  title: string;
  description: string;
  skills: string[];
  location: string;
};

const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

// Case-insensitive dedupe that keeps the first spelling it saw.
function distinct(values: string[]) {
  const seen = new Map<string, string>();
  for (const value of values) {
    const key = normalize(value);
    if (key && !seen.has(key)) seen.set(key, value.trim());
  }
  return [...seen.values()];
}

function rankSkills(jobs: JobDoc[]) {
  const tally = new Map<string, number>();
  for (const job of jobs)
    for (const skill of job.skills) tally.set(skill, (tally.get(skill) ?? 0) + 1);
  return [...tally]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([s]) => s);
}

// Everything the suggestion endpoint can offer, built once from the open
// roles and cached with the board (see getCachedVocabulary).
export function buildVocabulary(jobs: JobDoc[]): Vocabulary {
  // The board matches q against title, description and skills, so a label's
  // count is the number of roles whose text contains it.
  const haystacks = jobs.map((job) =>
    normalize(`${job.title} ${job.description} ${job.skills.join(" ")}`),
  );
  const mentions = (label: string) => {
    const needle = normalize(label);
    return haystacks.filter((text) => text.includes(needle)).length;
  };
  const locations = jobs.map((job) => normalize(job.location));
  const inLocation = (label: string) => {
    const needle = normalize(label);
    return locations.filter((text) => text.includes(needle)).length;
  };

  return {
    roles: distinct(jobs.map((job) => job.title)).map((label) => ({
      label,
      count: mentions(label),
    })),
    skills: distinct(jobs.flatMap((job) => job.skills)).map((label) => ({
      label,
      count: mentions(label),
    })),
    categories: jobCategories.map((category) => {
      const matcher = categoryMatchers.find((m) => m.slug === category.slug)!;
      const members = jobs.filter((job) => inCategory(matcher, job));
      return {
        label: category.title,
        value: category.q,
        count: members.length,
        keywords: category.keywords,
        skills: rankSkills(members),
      };
    }),
    locations: distinct(jobs.map((job) => job.location)).map((label) => ({
      label,
      count: inLocation(label),
    })),
  };
}

// How well a label answers the typed text: 4 starts with the whole query,
// 3 every word of the query starts a word of the label, 2 the query appears
// inside, 1 at least one word does. The last tier is what turns "software
// engineer" into every engineering role on a small board.
function matchScore(label: string, query: string, tokens: string[]) {
  const text = normalize(label);
  if (text.startsWith(query)) return 4;
  const startsWord = (token: string) =>
    new RegExp(`(?:^|[^a-z0-9])${escape(token)}`).test(text);
  if (tokens.every(startsWord)) return 3;
  if (text.includes(query)) return 2;
  if (tokens.some((token) => token.length > 1 && startsWord(token))) return 1;
  return 0;
}

function keywordScore(keywords: string[], tokens: string[]) {
  const hits = (token: string) =>
    keywords.some((keyword) => keyword === token || keyword.startsWith(token));
  if (tokens.every(hits)) return 3;
  return tokens.some((token) => token.length > 1 && hits(token)) ? 1 : 0;
}

// Cities people search for even before a role is posted there. Each row
// still carries its real count, so a city with nothing open says so.
const cities: Array<{ label: string; aliases?: string[] }> = [
  { label: "Bengaluru", aliases: ["Bangalore"] },
  { label: "Hyderabad" },
  { label: "Pune" },
  { label: "Mumbai", aliases: ["Bombay"] },
  { label: "Delhi", aliases: ["New Delhi"] },
  { label: "Gurugram", aliases: ["Gurgaon"] },
  { label: "Noida" },
  { label: "Chennai", aliases: ["Madras"] },
  { label: "Kolkata", aliases: ["Calcutta"] },
  { label: "Ahmedabad" },
  { label: "Jaipur" },
  { label: "Chandigarh" },
  { label: "Indore" },
  { label: "Kochi", aliases: ["Cochin"] },
  { label: "Coimbatore" },
  { label: "Bhubaneswar" },
  { label: "Thiruvananthapuram", aliases: ["Trivandrum"] },
  { label: "Remote" },
];

type Scored = { suggestion: Suggestion; score: number };

function rank(rows: Scored[], limit: number) {
  return rows
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.suggestion.count - a.suggestion.count ||
        a.suggestion.label.localeCompare(b.suggestion.label),
    )
    .slice(0, limit)
    .map((row) => row.suggestion);
}

export function suggestKeywords(vocabulary: Vocabulary, input: string): Suggestion[] {
  const query = normalize(input);
  if (!query) {
    return rank(
      vocabulary.categories
        .filter((category) => category.count > 0)
        .map((category) => ({
          score: 0,
          suggestion: {
            label: category.label,
            value: category.value,
            kind: "category",
            count: category.count,
          },
        })),
      6,
    );
  }

  const tokens = query.split(" ");
  const rows: Scored[] = [];
  const seen = new Set<string>();
  const add = (suggestion: Suggestion, score: number) => {
    const key = `${suggestion.kind}:${normalize(suggestion.label)}`;
    if (score <= 0 || seen.has(key)) return;
    seen.add(key);
    rows.push({ suggestion, score });
  };

  for (const role of vocabulary.roles)
    add(
      { label: role.label, value: role.label, kind: "role", count: role.count },
      matchScore(role.label, query, tokens),
    );
  for (const skill of vocabulary.skills)
    add(
      { label: skill.label, value: skill.label, kind: "skill", count: skill.count },
      matchScore(skill.label, query, tokens),
    );

  // A category that clearly matches ("frontend", "react") also brings the
  // skills its open roles ask for, so the list reads as "related to", not
  // just "contains the letters".
  const related: string[] = [];
  for (const category of vocabulary.categories) {
    const byName = matchScore(category.label, query, tokens);
    const score = Math.max(byName, keywordScore(category.keywords, tokens));
    // An empty category is worth a row only when its name was typed, not when
    // one of its tools was.
    if (!category.count && byName < 3) continue;
    add(
      {
        label: category.label,
        value: category.value,
        kind: "category",
        count: category.count,
      },
      score,
    );
    if (score >= 3) related.push(...category.skills);
  }
  for (const label of distinct(related)) {
    const skill = vocabulary.skills.find((s) => normalize(s.label) === normalize(label));
    if (skill)
      add(
        { label: skill.label, value: skill.label, kind: "skill", count: skill.count },
        1.5,
      );
  }

  return rank(rows, 10);
}

export function suggestLocations(vocabulary: Vocabulary, input: string): Suggestion[] {
  const query = normalize(input);
  const toSuggestion = (entry: Entry): Suggestion => ({
    label: entry.label,
    value: entry.label,
    kind: "location",
    count: entry.count,
  });

  if (!query) {
    return rank(
      vocabulary.locations.map((entry) => ({
        score: 0,
        suggestion: toSuggestion(entry),
      })),
      8,
    );
  }

  const tokens = query.split(" ");
  const known = vocabulary.locations.map((entry) => normalize(entry.label));
  // "Bangalore" should find the roles posted under "Bengaluru".
  const aliasesOf = (label: string) =>
    cities
      .filter((city) => normalize(label).includes(normalize(city.label)))
      .flatMap((city) => city.aliases ?? []);
  const best = (label: string, aliases: string[]) =>
    Math.max(
      matchScore(label, query, tokens),
      ...aliases.map((alias) => matchScore(alias, query, tokens)),
    );
  const rows: Scored[] = vocabulary.locations.map((entry) => ({
    suggestion: toSuggestion(entry),
    score: best(entry.label, aliasesOf(entry.label)),
  }));
  for (const city of cities) {
    const needle = normalize(city.label);
    // A city already named by an open role is covered by that row.
    if (known.some((label) => label.includes(needle))) continue;
    rows.push({
      suggestion: toSuggestion({ label: city.label, count: 0 }),
      score: best(city.label, city.aliases ?? []),
    });
  }

  return rank(
    rows.filter((row) => row.score > 0),
    8,
  );
}
