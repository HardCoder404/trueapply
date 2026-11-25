import "server-only";

import { getDb } from "@/db";
import { cronRuns } from "@/db/schema";

// Shared wrapper for /api/cron/* routes: checks the bearer secret, times the job
// and records the outcome so the admin dashboard can show cron health.
export async function runCron(
  name: string,
  request: Request,
  job: () => Promise<Record<string, unknown>>,
) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const started = Date.now();
  try {
    const result = await job();
    await getDb()
      .insert(cronRuns)
      .values({
        name,
        ok: true,
        durationMs: Date.now() - started,
        result,
      });
    return Response.json(result);
  } catch (error) {
    console.error(`Cron ${name} failed`, error);
    await getDb()
      .insert(cronRuns)
      .values({
        name,
        ok: false,
        durationMs: Date.now() - started,
        result: { error: error instanceof Error ? error.message : String(error) },
      })
      .catch(() => undefined);
    return new Response("Cron failed", { status: 500 });
  }
}
