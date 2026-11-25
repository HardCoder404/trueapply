import { siteConfig } from "@/lib/constants";
import { ogCard, ogContentType, ogSize } from "@/lib/og/card";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogCard({
    eyebrow: "Hiring, verified",
    title: siteConfig.tagline,
    lines: ["Reality Scores on every role. Graded skills on every candidate."],
  });
}
