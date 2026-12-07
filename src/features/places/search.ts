import { cacheLife } from "next/cache";

export type CityMatch = {
  name: string;
  region: string | null;
  country: string;
};

type GeoResult = {
  name: string;
  feature_code?: string;
  country?: string;
  country_code?: string;
  admin1?: string;
  population?: number;
};

// Cities and towns whose name starts with what was typed, from the free
// Open-Meteo place search (no key). Indian places come first, then the
// bigger ones; hills, rivers and the like are left out.
export async function searchCities(query: string): Promise<CityMatch[]> {
  "use cache";
  cacheLife("days");

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "20");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return [];
    const { results = [] } = (await response.json()) as { results?: GeoResult[] };

    const seen = new Set<string>();
    return results
      .filter((place) => place.feature_code?.startsWith("PPL") && place.country)
      .sort(
        (a, b) =>
          Number(b.country_code === "IN") - Number(a.country_code === "IN") ||
          (b.population ?? 0) - (a.population ?? 0),
      )
      .map((place) => ({
        name: place.name,
        region: place.admin1 && place.admin1 !== place.name ? place.admin1 : null,
        country: place.country!,
      }))
      .filter((city) => {
        const key = `${city.name}|${city.region}|${city.country}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 8);
  } catch {
    return [];
  }
}
