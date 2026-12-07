import { auth } from "@clerk/nextjs/server";

import { searchCompanies } from "@/features/companies/search";

// Company names for a recruiter setting up, marking the ones already here.
export async function GET(request: Request) {
  const { isAuthenticated } = await auth();
  if (!isAuthenticated) return Response.json([], { status: 401 });

  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (query.length < 2) return Response.json([]);

  return Response.json(await searchCompanies(query), {
    headers: { "Cache-Control": "private, max-age=300" },
  });
}
