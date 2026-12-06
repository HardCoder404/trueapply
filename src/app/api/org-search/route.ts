import { auth } from "@clerk/nextjs/server";

import { searchOrgs } from "@/features/settings/org-search";

// Company and college names for the experience and education forms.
export async function GET(request: Request) {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) return Response.json([], { status: 401 });

  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") === "school" ? "school" : "company";
  const query = (params.get("q") ?? "").trim().slice(0, 80);
  if (query.length < 2) return Response.json([]);

  return Response.json(await searchOrgs(kind, query), {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}
