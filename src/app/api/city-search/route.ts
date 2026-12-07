import { auth } from "@clerk/nextjs/server";

import { searchCities } from "@/features/places/search";

// City suggestions for the location fields. Signed-in only, so it is not an
// open relay to the place search.
export async function GET(request: Request) {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) return Response.json([], { status: 401 });

  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (query.length < 2) return Response.json([]);

  return Response.json(await searchCities(query), {
    headers: { "Cache-Control": "private, max-age=86400" },
  });
}
