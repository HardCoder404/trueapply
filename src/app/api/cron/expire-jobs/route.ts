import { and, eq, lt } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { getDb } from "@/db";
import { jobs } from "@/db/schema";
import { closeExpiredAttempts } from "@/features/challenges/expiry";
import { settleStaleDefenses } from "@/features/challenges/settle";
import { removeJobIndex } from "@/features/coach/index-jobs";
import { revalidateJobCache } from "@/features/jobs/cache";
import { tellApplicantsRoleClosed } from "@/features/notifications/role-closed";
import { runCron } from "@/lib/cron";

// Model calls and batches can run for minutes; this is Vercel's ceiling.
export const maxDuration = 300;

export function GET(request: Request) {
  return runCron("expire-jobs", request, async () => {
    const archived = await getDb()
      .update(jobs)
      .set({ status: "archived" })
      .where(and(eq(jobs.status, "open"), lt(jobs.deadline, new Date())))
      .returning({ id: jobs.id, slug: jobs.slug });

    if (archived.length) {
      await removeJobIndex(archived.map((job) => job.id));
      await tellApplicantsRoleClosed(
        archived.map((job) => job.id),
        true,
      );
      revalidatePath("/jobs");
      for (const job of archived) {
        revalidateJobCache(job.slug);
        revalidatePath(`/jobs/${job.slug}`);
      }
    }

    // Attempts whose clock ran out with nobody on the page get their last
    // autosave graded.
    const closed = await closeExpiredAttempts();
    // Defence rounds nobody came back to in a day settle with what they have.
    const settled = await settleStaleDefenses();

    return { archived: archived.length, closed, settled };
  });
}
