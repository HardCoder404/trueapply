import { and, eq, notExists } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/db";
import { challenges, jobs } from "@/db/schema";
import { ensureChallenges } from "@/features/challenges/ensure";
import { runCron } from "@/lib/cron";

// An open role with no challenges cannot be applied to. Publishing no longer
// lets one through, but an older role, or one whose set was switched off,
// gets its challenges written here.
export function GET(request: Request) {
  return runCron("backfill-challenges", request, async () => {
    const db = getDb();
    const bare = await db
      .select({
        id: jobs.id,
        slug: jobs.slug,
        title: jobs.title,
        description: jobs.description,
        skills: jobs.skills,
      })
      .from(jobs)
      .where(
        and(
          eq(jobs.status, "open"),
          notExists(
            db
              .select({ id: challenges.id })
              .from(challenges)
              .where(and(eq(challenges.jobId, jobs.id), eq(challenges.active, true))),
          ),
        ),
      )
      .limit(10);

    let written = 0;
    for (const job of bare) {
      if (await ensureChallenges(job)) {
        written += 1;
        revalidatePath(`/jobs/${job.slug}/challenges`);
      }
    }
    return { bare: bare.length, written };
  });
}
