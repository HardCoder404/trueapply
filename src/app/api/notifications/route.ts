import { getCurrentUser } from "@/features/auth/queries";
import { listNotifications, notificationVersion } from "@/features/notifications/queries";

export async function GET() {
  const account = await getCurrentUser();
  if (!account) return new Response("Unauthorized", { status: 401 });

  const [items, version] = await Promise.all([
    listNotifications(account.id),
    notificationVersion(account.id),
  ]);
  return Response.json(
    { items, ...version },
    { headers: { "cache-control": "private, no-store" } },
  );
}
