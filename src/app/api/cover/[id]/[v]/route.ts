import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { profileCovers } from "@/db/schema";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// A seeker's cover image. The last part of the address is the upload time, so
// whatever an address returns never changes and can be cached for a year.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/cover/[id]/[v]">,
) {
  const { id } = await params;
  if (!uuid.test(id)) return new Response(null, { status: 404 });

  const [cover] = await getDb()
    .select({ mime: profileCovers.mime, data: profileCovers.data })
    .from(profileCovers)
    .where(eq(profileCovers.userId, id))
    .limit(1);
  if (!cover) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(Buffer.from(cover.data, "base64")), {
    headers: {
      "content-type": cover.mime,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
