import { domainPattern } from "@/features/settings/background";

// A company's or college's logo by its website, fetched here so the page
// only loads images from its own origin. A site with no icon gets a 404 and
// the page falls back to the initial.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ domain: string }> },
) {
  const { domain } = await params;
  if (!domainPattern.test(domain)) return new Response(null, { status: 404 });

  const response = await fetch(
    `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
    { signal: AbortSignal.timeout(5000), next: { revalidate: 604_800 } },
  ).catch(() => null);
  const type = response?.headers.get("content-type") ?? "";
  if (!response?.ok || !type.startsWith("image/"))
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "public, max-age=86400" },
    });

  return new Response(await response.arrayBuffer(), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=604800, stale-while-revalidate=86400",
    },
  });
}
