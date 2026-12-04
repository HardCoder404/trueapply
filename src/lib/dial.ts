// Working with a phone number as a country calling code plus the rest.

type Code = { iso: string; dial: string };

// The country whose code is meant when several share one, like +1.
const usual: Record<string, string> = { "1": "US", "7": "RU", "44": "GB", "61": "AU" };

const digitsOf = (value: string) => value.replace(/\D/g, "");

// The flag emoji for a two-letter country code.
export function flagOf(iso: string) {
  return String.fromCodePoint(
    ...[...iso.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)),
  );
}

// Splits a stored number, "+91 98765 43210", into its country and the rest,
// matching the longest calling code. A number without a + keeps the country
// passed in, since there is nothing to read one from.
export function splitPhone<T extends Code>(value: string, codes: T[], fallback: T) {
  const typed = value.trim();
  if (!typed.startsWith("+")) return { code: fallback, number: typed };

  const digits = digitsOf(typed);
  let best: T | undefined;
  for (const code of codes) {
    const dial = digitsOf(code.dial);
    if (!digits.startsWith(dial)) continue;
    const longer = !best || dial.length > digitsOf(best.dial).length;
    const sameButUsual =
      best && dial.length === digitsOf(best.dial).length && usual[dial] === code.iso;
    if (longer || sameButUsual) best = code;
  }
  if (!best) return { code: fallback, number: typed };

  // Drop as many digits from the front as the code has, with whatever
  // spaces or dashes sat among them.
  let left = digitsOf(best.dial).length;
  let at = 1;
  while (left > 0 && at < typed.length) {
    if (/\d/.test(typed[at])) left -= 1;
    at += 1;
  }
  return { code: best, number: typed.slice(at).replace(/^[\s()-]+/, "") };
}

// The number as it is saved: the code, a space, then the rest as typed. A
// number that still carries its own + code (one not in the list) is saved
// as it stands.
export function joinPhone(dial: string, number: string) {
  const rest = number.trim();
  if (!rest) return "";
  return rest.startsWith("+") ? rest : `${dial} ${rest}`;
}
