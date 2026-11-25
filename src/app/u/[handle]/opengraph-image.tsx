import { getCachedPortfolio } from "@/features/challenges/cache";
import { ogCard, ogContentType, ogSize } from "@/lib/og/card";

export const alt = "Verified skill portfolio on TrueApply";
export const size = ogSize;
export const contentType = ogContentType;

export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const portfolio = await getCachedPortfolio((await params).handle);
  if (!portfolio) {
    return ogCard({ eyebrow: "Portfolio", title: "Profile not found" });
  }
  const top = portfolio.skillScores.slice(0, 4).map((s) => `${s.skill} ${s.score}`);
  return ogCard({
    eyebrow: "Verified skills",
    title: portfolio.name,
    lines: [portfolio.seekerProfile?.headline ?? "Job seeker", top.join(" · ")].filter(
      Boolean,
    ),
    stat: { label: "Verified", value: String(portfolio.skillScores.length) },
  });
}
