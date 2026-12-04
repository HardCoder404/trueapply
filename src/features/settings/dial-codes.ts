import "server-only";

import { cacheLife } from "next/cache";

export type DialCode = { iso: string; name: string; dial: string };

// A free list of countries and their calling codes, with no key needed. It
// hardly ever changes, so it is fetched about once a week.
const source = "https://countriesnow.space/api/v0.1/countries/codes";

// Enough to keep the field usable on the rare day the list cannot be fetched.
const fallback: DialCode[] = [
  { iso: "AU", name: "Australia", dial: "+61" },
  { iso: "CA", name: "Canada", dial: "+1" },
  { iso: "DE", name: "Germany", dial: "+49" },
  { iso: "IN", name: "India", dial: "+91" },
  { iso: "SG", name: "Singapore", dial: "+65" },
  { iso: "AE", name: "United Arab Emirates", dial: "+971" },
  { iso: "GB", name: "United Kingdom", dial: "+44" },
  { iso: "US", name: "United States", dial: "+1" },
];

async function fetchDialCodes() {
  "use cache";
  cacheLife("weeks");

  const response = await fetch(source, { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new Error(`Dial codes answered ${response.status}`);
  const body = (await response.json()) as {
    data?: Array<{ code?: string; dial_code?: string }>;
  };

  // The list's own names are uneven ("AmericanSamoa"), so the names come from
  // the standard region names instead.
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const codes = (body.data ?? [])
    .flatMap((row) => {
      const iso = row.code?.trim().toUpperCase() ?? "";
      const dial = row.dial_code?.trim() ?? "";
      if (!/^[A-Z]{2}$/.test(iso) || !/^\+\d[\d ]{0,6}$/.test(dial)) return [];
      return [{ iso, dial, name: names.of(iso) ?? iso }];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  // A short answer means the list changed shape; better the fallback than
  // half the world missing for a week.
  if (codes.length < 100) throw new Error(`Dial codes came back with ${codes.length}`);
  return codes;
}

// Every country and its calling code, by name. A failed fetch is not cached,
// so the next request tries again.
export async function dialCodes(): Promise<DialCode[]> {
  try {
    return await fetchDialCodes();
  } catch (error) {
    console.error(error);
    return fallback;
  }
}
