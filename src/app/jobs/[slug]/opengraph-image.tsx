import { getCachedJob } from "@/features/jobs/cache";
import { formatSalaryRange } from "@/lib/format";
import { ogCard, ogContentType, ogSize } from "@/lib/og/card";

export const alt = "Role on TrueApply";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const job = await getCachedJob((await params).slug);
  if (!job) {
    return ogCard({
      eyebrow: "Job board",
      title: "This role has closed",
      lines: ["Browse open roles on TrueApply."],
    });
  }
  return ogCard({
    eyebrow: "Open role",
    title: job.title,
    lines: [
      `${job.company.name} · ${job.location}${job.remote ? " · Remote" : ""}`,
      formatSalaryRange(job.salaryMin, job.salaryMax),
    ],
    stat:
      job.realityScore != null
        ? { label: "Reality Score", value: String(job.realityScore) }
        : undefined,
  });
}
