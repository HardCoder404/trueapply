import "server-only";

import type { ChallengeBrief } from "@/db/schema";

import { safeBrief } from "./brief";
import { psqlTable, textParsers, type Result } from "./runner/psql";

// The moment an example says it is ("-- Assume now() = '2023-01-15 00:00'").
function assumedNow(input: string) {
  return (
    input.match(
      /(?:now\(\)|current_date|current_timestamp|today)\s*(?:=|is)\s*'([^']+)'/i,
    )?.[1] ?? null
  );
}

const readsClock = (sql: string) =>
  /\bnow\(\)|\bcurrent_(date|timestamp)\b|\blocaltimestamp\b/i.test(sql);

function pinClock(query: string, now: string | null) {
  if (!now) return query;
  return query
    .replace(
      /\bnow\(\)|\bcurrent_timestamp\b|\blocaltimestamp\b/gi,
      `'${now}'::timestamp`,
    )
    .replace(/\bcurrent_date\b/gi, `'${now}'::date`);
}

// Two tables match when their cells do, however they were laid out.
const createsTables = (sql: string) => /\bcreate\s+(temp\w*\s+)?table\b/i.test(sql);

// The last table the reference writes to, if it writes one.
function writtenTable(sql: string) {
  const targets = [...sql.matchAll(/\b(?:insert\s+into|merge\s+into)\s+([\w.]+)/gi)];
  return targets.at(-1)?.[1] ?? null;
}

const squash = (text: string) =>
  text
    .replace(/\(\d+ rows?\)/g, "")
    .replace(/[\s|+-]/g, "")
    .toLowerCase();

// Expected outputs of SQL examples come from Postgres, not from the writer:
// the hidden reference query runs on each example's data and its result
// becomes the expected output. An example that cannot be run that way is
// dropped, because a wrong expected output is worse than none.
// SQL that can stall the process: sleeping, recursion, huge strings or a
// generated series far larger than any example needs.
export function heavySql(sql: string) {
  if (/\bpg_sleep|\bwith\s+recursive\b|\brepeat\s*\(|\blpad\s*\(|\brpad\s*\(/i.test(sql))
    return true;
  return [...sql.matchAll(/generate_series\s*\(([^)]*)\)/gi)].some((match) =>
    (match[1].match(/\d+/g) ?? []).some((n) => Number(n) > 10_000),
  );
}

export async function settleBrief(
  brief: ChallengeBrief,
  language: string | null,
  reference: string | null | undefined,
  // Told why an example was left out.
  onDrop?: (reason: string) => void,
): Promise<ChallengeBrief> {
  const safe = safeBrief(brief, language);
  if (language !== "sql") return safe;
  if (!reference?.trim()) {
    if (safe.examples.length) onDrop?.("no reference query to check the examples with");
    return { ...safe, examples: [] };
  }

  // PGlite runs inside this server process and ignores statement_timeout, so
  // anything that can sleep or run away is never executed here.
  if (heavySql(reference)) {
    if (safe.examples.length) onDrop?.("the reference query could run for too long");
    return { ...safe, examples: [] };
  }

  const { PGlite } = await import("@electric-sql/pglite");
  type Db = InstanceType<typeof PGlite>;
  const examples: ChallengeBrief["examples"] = [];
  let db: Db | null = null;
  for (const example of safe.examples) {
    if (heavySql(example.input)) {
      onDrop?.("the sample data could run for too long");
      continue;
    }
    // An example that creates its tables starts over; one that only adds
    // rows carries on from the example before it.
    if (createsTables(example.input) || !db) {
      await db?.close();
      db = new PGlite();
    }
    try {
      await db.exec(example.input);
      const now = assumedNow(example.input);
      if (!now && readsClock(reference)) {
        onDrop?.("the query reads the clock but the example does not fix it");
        continue;
      }
      const results = (await db.exec(pinClock(reference, now), {
        parsers: textParsers,
      })) as Result[];
      let shown = results.findLast((result) => result.fields.length > 0);
      // A model that writes a table rather than returning rows: the table
      // it wrote is the result.
      const written = writtenTable(reference);
      if (!shown && written) {
        const [table] = (await db.exec(
          `select * from ${written} order by 1, 2`,
        )) as Result[];
        shown = table;
      }
      if (!shown) {
        onDrop?.("the reference query returned no rows to show");
        continue;
      }
      const output = psqlTable(shown);
      examples.push({
        ...example,
        output,
        // The writer's explanation was about its own output; keep it only
        // when Postgres agrees with that output.
        explanation:
          squash(output) === squash(example.output) ? example.explanation : null,
      });
    } catch (error) {
      // Sample data or reference that does not run: leave the example out,
      // and start the next one clean.
      onDrop?.((error as Error).message);
      await db.close();
      db = null;
    }
  }
  await db?.close();
  return { ...safe, examples };
}
