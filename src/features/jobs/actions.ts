"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { jobs } from "@/db/schema";
import { getCurrentUser } from "@/features/auth/queries";
import { ensureChallenges } from "@/features/challenges/ensure";
import { indexJobById, removeJobIndex } from "@/features/coach/index-jobs";
import { revalidateCompanyPage } from "@/features/companies/cache";
import { revalidateJobCache } from "./cache";
import { lakhsToInr, slugify } from "@/lib/format";

import { companyHistory, countRecentJobs, getCompanyJob } from "./queries";
import { scoreJob } from "./reality-score";
import { jobSchema } from "./schemas";
import { tellApplicantsRoleClosed } from "@/features/notifications/role-closed";
import { limitMessage, takeAllowance } from "@/lib/usage";

export type JobFormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
} | null;

const dailyPostLimit = 10;

async function recruiterCompany() {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  if (!account || account.role !== "recruiter" || !account.company) return null;
  return { ...account.company, recruiterId: account.id };
}

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function syncIndex(jobId: string, open: boolean) {
  try {
    if (open) await indexJobById(jobId);
    else await removeJobIndex([jobId]);
  } catch (error) {
    console.error("Job index sync failed", error);
  }
}

function revalidateJobPaths(slug?: string, companySlug?: string | null) {
  if (slug) revalidateJobCache(slug);
  if (companySlug) revalidateCompanyPage(companySlug);
  revalidatePath("/jobs");
  revalidatePath("/recruiter/jobs");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/jobs/${slug}`);
}

export async function saveJob(
  _previous: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  const company = await recruiterCompany();
  if (!company) return { message: "Only recruiters with a company can post roles." };

  const parsed = jobSchema.safeParse({
    title: text(formData, "title"),
    description: text(formData, "description"),
    salaryMinLakhs: text(formData, "salaryMinLakhs"),
    salaryMaxLakhs: text(formData, "salaryMaxLakhs"),
    location: text(formData, "location"),
    workplace: text(formData, "workplace"),
    employmentType: text(formData, "employmentType"),
    department: text(formData, "department"),
    experienceMin: text(formData, "experienceMin") || "0",
    experienceMax: text(formData, "experienceMax"),
    openings: text(formData, "openings") || "1",
    skills: formData.getAll("skills").filter((s): s is string => typeof s === "string"),
    deadline: text(formData, "deadline"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const jobId = text(formData, "jobId") || null;
  const publish = text(formData, "intent") === "publish";
  const db = getDb();

  const existing = jobId ? await getCompanyJob(jobId, company.id) : null;
  if (jobId && !existing) return { message: "That role no longer exists." };
  if (existing?.status === "archived")
    return { message: "Archived roles cannot be edited." };

  if (!existing) {
    const recent = await countRecentJobs(company.id, new Date(Date.now() - 86_400_000));
    if (recent >= dailyPostLimit) {
      return {
        message: `You have posted ${dailyPostLimit} roles in the last day. Try again tomorrow.`,
      };
    }
  }

  // Publishing scores the role and writes its challenges with the model.
  if (publish && !(await takeAllowance(company.recruiterId, "writer"))) {
    return { message: limitMessage("writer") };
  }

  const data = parsed.data;
  const id = existing?.id ?? crypto.randomUUID();
  const draft = {
    title: data.title,
    description: data.description,
    salaryMin: lakhsToInr(data.salaryMinLakhs),
    salaryMax: lakhsToInr(data.salaryMaxLakhs),
    location: data.location,
    remote: data.workplace === "remote",
    workplace: data.workplace,
    employmentType: data.employmentType,
    department: data.department,
    experienceMin: data.experienceMin,
    experienceMax: data.experienceMax,
    openings: data.openings,
    skills: data.skills,
    deadline: data.deadline,
  };

  const scored = publish
    ? await scoreJob(draft, await companyHistory(company.id, company.verified))
    : null;
  const values = {
    ...draft,
    slug: existing?.slug ?? `${slugify(data.title)}-${id.slice(0, 6)}`,
    companyId: company.id,
    // Opened below, once the role has its challenges.
    status: existing?.status ?? ("draft" as const),
    realityScore: scored?.score ?? existing?.realityScore ?? null,
    realityBreakdown: scored?.breakdown ?? existing?.realityBreakdown ?? null,
    publishedAt: existing?.publishedAt ?? null,
  };

  if (existing) {
    await db.update(jobs).set(values).where(eq(jobs.id, id));
  } else {
    await db.insert(jobs).values({ id, ...values });
  }

  let open = values.status === "open";
  let notice = "";
  if (publish) {
    if (await ensureChallenges({ id, ...draft })) {
      open = true;
      await db
        .update(jobs)
        .set({ status: "open", publishedAt: values.publishedAt ?? new Date() })
        .where(eq(jobs.id, id));
    } else if (!open) {
      notice = "?notice=publish-failed";
    }
  }
  await syncIndex(id, open);

  revalidateJobPaths(values.slug, company.slug);
  redirect(`/recruiter/jobs/${id}${notice}`);
}

export async function publishJob(formData: FormData) {
  const company = await recruiterCompany();
  const job = company ? await getCompanyJob(text(formData, "jobId"), company.id) : null;
  if (!company || !job || job.status === "archived") return;
  if (!(await takeAllowance(company.recruiterId, "writer")))
    redirect(`/recruiter/jobs/${job.id}?notice=limit`);

  // No challenges, no way to apply: the role stays as it is until the
  // writer can produce them.
  if (!(await ensureChallenges(job)))
    redirect(`/recruiter/jobs/${job.id}?notice=publish-failed`);

  const scored = await scoreJob(job, await companyHistory(company.id, company.verified));
  await getDb()
    .update(jobs)
    .set({
      status: "open",
      realityScore: scored.score,
      realityBreakdown: scored.breakdown,
      publishedAt: job.publishedAt ?? new Date(),
    })
    .where(eq(jobs.id, job.id));

  await syncIndex(job.id, true);

  revalidateJobPaths(job.slug, company.slug);
  redirect(`/recruiter/jobs/${job.id}`);
}

export async function closeJob(formData: FormData) {
  const company = await recruiterCompany();
  const job = company ? await getCompanyJob(text(formData, "jobId"), company.id) : null;
  if (!company || !job || job.status !== "open") return;

  await getDb().update(jobs).set({ status: "closed" }).where(eq(jobs.id, job.id));
  await syncIndex(job.id, false);
  await tellApplicantsRoleClosed([job.id], false);

  revalidateJobPaths(job.slug, company.slug);
  redirect(`/recruiter/jobs/${job.id}`);
}
