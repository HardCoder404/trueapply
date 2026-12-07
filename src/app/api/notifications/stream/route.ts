import { getCurrentUser } from "@/features/auth/queries";
import { notificationVersion } from "@/features/notifications/queries";

// Each check is a database query, so every open tab polls gently.
const pollMs = 10_000;
// The browser reconnects on its own when the stream ends, which keeps one
// request from running past a serverless time limit.
const maxMs = 50_000;

export async function GET(request: Request) {
  const account = await getCurrentUser();
  if (!account) return new Response("Unauthorized", { status: 401 });

  const userId = account.id;
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const startedAt = Date.now();
      let last = "";
      const send = (text: string) => controller.enqueue(encoder.encode(text));

      send("retry: 3000\n\n");
      while (Date.now() - startedAt < maxMs && !request.signal.aborted) {
        try {
          const version = await notificationVersion(userId);
          const key = `${version.latest}:${version.unread}`;
          if (key !== last) {
            last = key;
            send(`data: ${JSON.stringify(version)}\n\n`);
          } else {
            send(": keep-alive\n\n");
          }
        } catch {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, pollMs));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
