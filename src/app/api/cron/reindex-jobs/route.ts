import { reindexOpenJobs } from "@/features/coach/index-jobs";
import { reindexSeekers } from "@/features/talent/index-seekers";
import { runCron } from "@/lib/cron";

export function GET(request: Request) {
  return runCron("reindex", request, async () => {
    const [jobs, seekers] = await Promise.all([reindexOpenJobs(), reindexSeekers()]);
    return { jobs, seekers };
  });
}
