export type Result = {
  rows: Record<string, unknown>[];
  fields: { name: string }[];
  affectedRows?: number;
};

// Dates and times come back as Postgres prints them, rather than as
// JavaScript Dates shifted into the machine's time zone.
const asText = (value: string) => value;
export const textParsers = {
  1082: asText, // date
  1083: asText, // time
  1114: asText, // timestamp
  1184: asText, // timestamptz
  1186: asText, // interval
};

function cell(value: unknown) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

// A result laid out the way psql prints it.
export function psqlTable({ rows, fields }: Result) {
  const names = fields.map((field) => field.name);
  const body = rows.map((row) => fields.map((field) => cell(row[field.name])));
  const widths = names.map((name, i) =>
    Math.max(name.length, ...body.map((line) => line[i].length)),
  );
  const line = (values: string[]) =>
    values.map((v, i) => ` ${v.padEnd(widths[i])} `).join("|");
  return [
    line(names),
    widths.map((w) => "-".repeat(w + 2)).join("+"),
    ...body.map(line),
    `(${rows.length} row${rows.length === 1 ? "" : "s"})`,
  ].join("\n");
}
