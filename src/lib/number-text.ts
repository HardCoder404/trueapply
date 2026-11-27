// What a number field keeps of what was typed or pasted.
//   digits   whole numbers: a score, minutes
//   decimal  digits with one point and at most `places` after it: lakhs a year
//   phone    digits, spaces, dashes and brackets, with + only at the start
export type NumberKind = "digits" | "decimal" | "phone";

export function keepNumber(value: string, kind: NumberKind, places = 2) {
  if (kind === "digits") return value.replace(/\D/g, "");
  if (kind === "phone") return value.replace(/[^\d\s()+-]/g, "").replace(/(?!^)\+/g, "");
  const [whole, ...fraction] = value.replace(/[^\d.]/g, "").split(".");
  return fraction.length ? `${whole}.${fraction.join("").slice(0, places)}` : whole;
}
