import type { ChallengeBrief } from "@/db/schema";

// The tables a SQL challenge runs against. When an example spells out its
// sample data in SQL, that is used as is. Otherwise the tables listed in the
// starter code ("-- payments(id, amount, captured_at)") are created empty,
// with column types read off the names.
export function sqlSetup(challenge: {
  starterCode: string | null;
  brief: ChallengeBrief | null;
}): { sql: string; source: string } | null {
  const examples = challenge.brief?.examples ?? [];
  const index = examples.findIndex((example) =>
    /\bcreate\s+(temp\w*\s+)?table\b/i.test(example.input),
  );
  if (index >= 0) {
    return {
      sql: examples[index].input,
      source: `the sample data in Example ${index + 1}`,
    };
  }

  const tables = [
    ...(challenge.starterCode ?? "").matchAll(/^\s*--\s*(\w+)\s*\(([^)]*)\)/gm),
  ];
  if (tables.length === 0) return null;
  const sql = tables
    .map(([, name, columns]) => {
      const list = columns
        .split(",")
        .map((column) => column.trim())
        .filter(Boolean)
        .map((column) => `${column} ${typeFor(column)}`);
      return `create table ${name} (${list.join(", ")});`;
    })
    .join("\n");
  return {
    sql,
    source: `empty tables from the starter code (${tables.map(([, name]) => name).join(", ")})`,
  };
}

function typeFor(column: string) {
  const name = column.toLowerCase();
  if (name === "id" || name.endsWith("_id")) return "bigint";
  if (name.endsWith("_at")) return "timestamptz";
  if (name === "date" || name === "day" || name.endsWith("_date") || name.endsWith("_on"))
    return "date";
  if (/(amount|price|total|cost|balance|_minor|quantity|qty|count)/.test(name))
    return "numeric";
  if (name.startsWith("is_") || name.startsWith("has_")) return "boolean";
  return "text";
}
