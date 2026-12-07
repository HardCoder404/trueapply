import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { companyImages } from "@/db/schema";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// A company's logo or cover. The last part of the address is the upload time,
// so whatever an address returns never changes and can be cached for a year.
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/company-image/[id]/[kind]/[v]">,
) {
  const { id, kind } = await params;
  if (!uuid.test(id) || (kind !== "logo" && kind !== "cover"))
    return new Response(null, { status: 404 });

  const [image] = await getDb()
    .select({ mime: companyImages.mime, data: companyImages.data })
    .from(companyImages)
    .where(and(eq(companyImages.companyId, id), eq(companyImages.kind, kind)))
    .limit(1);
  if (!image) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(Buffer.from(image.data, "base64")), {
    headers: {
      "content-type": image.mime,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
