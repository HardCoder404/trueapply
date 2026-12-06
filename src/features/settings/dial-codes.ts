import "server-only";

import list from "./dial-codes.json";

export type DialCode = { iso: string; name: string; dial: string };

// Every country and its calling code, as [ISO code, dial code]. Calling codes
// hardly ever change, so the list lives here rather than being fetched: the
// free API it came from (countriesnow.space) rate-limits, and a failed fetch
// broke the edit page.
const codes = list as Array<[string, string]>;

// The standard region names, since the source's own were uneven
// ("AmericanSamoa").
export function dialCodes(): DialCode[] {
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return codes
    .map(([iso, dial]) => ({ iso, dial, name: names.of(iso) ?? iso }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
