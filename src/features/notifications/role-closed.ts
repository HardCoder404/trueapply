import "server-only";

import { and, eq, inArray, notInArray } from "drizzle-orm";

import { getDb } from "@/db";
import { applications, companies, jobs } from "@/db/schema";

import { roleClosedNotice, roleExpiredNotice } from "./messages";
import { notifyTeam, notifyUser } from "./notify";

// When roles stop taking applications, the people still in the running hear
// about it. A deadline that passes on its own also tells the hiring team.
export async function tellApplicantsRoleClosed(jobIds: string[], expired: boolean) {
  if (!jobIds.length) return;
  const db = getDb();
  const [waiting, roles] = await Promise.all([
    db
      .select({
        userId: applications.userId,
        jobTitle: jobs.title,
        companyName: companies.name,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .where(
        and(
          inArray(applications.jobId, jobIds),
          notInArray(applications.status, ["hired", "rejected"]),
        ),
      ),
    db
      .select({ id: jobs.id, title: jobs.title, companyId: jobs.companyId })
      .from(jobs)
      .where(inArray(jobs.id, jobIds)),
  ]);

  for (const row of waiting) {
    await notifyUser(row.userId, roleClosedNotice({ ...row, expired }));
  }
  if (expired) {
    for (const role of roles) {
      await notifyTeam(
        role.companyId,
        roleExpiredNotice({ jobTitle: role.title, jobId: role.id }),
      );
    }
  }
}
