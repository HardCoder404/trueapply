import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { projectShots } from "@/db/schema";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// A project's screenshot. The last part of the address is the upload time,
// so what an address returns never changes and can be cached for a year.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/project-shot/[user]/[project]/[v]">,
) {
  const { user, project } = await params;
  if (!uuid.test(user) || !uuid.test(project)) return new Response(null, { status: 404 });

  const [shot] = await getDb()
    .select({ mime: projectShots.mime, data: projectShots.data })
    .from(projectShots)
    .where(and(eq(projectShots.userId, user), eq(projectShots.projectId, project)))
    .limit(1);
  if (!shot) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(Buffer.from(shot.data, "base64")), {
    headers: {
      "content-type": shot.mime,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
