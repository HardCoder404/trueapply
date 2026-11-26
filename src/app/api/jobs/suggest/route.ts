import { z } from "zod";

import { getCachedVocabulary } from "@/features/jobs/cache";
import { suggestKeywords, suggestLocations } from "@/features/jobs/suggest";

const querySchema = z.object({
  field: z.enum(["q", "location"]),
  q: z.string().trim().max(80).default(""),
});

// Typeahead for the job search. Reads the cached vocabulary of open roles,
// so a keystroke never reaches the database.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    field: searchParams.get("field") ?? undefined,
    q: searchParams.get("q") ?? "",
  });
  if (!parsed.success) {
    return Response.json(
      { error: "field must be q or location, q up to 80 characters." },
      { status: 400 },
    );
  }

  const vocabulary = await getCachedVocabulary();
  const { field, q } = parsed.data;
  const items =
    field === "q" ? suggestKeywords(vocabulary, q) : suggestLocations(vocabulary, q);

  return Response.json(
    { items },
    {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
