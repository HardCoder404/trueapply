import type { SeekerProfile } from "@/features/auth/types";

// How many pages a person can add beyond Website, GitHub, LinkedIn and X.
export const maxExtraLinks = 6;

// Sites people often add, so a pasted link can name itself.
const knownSites: Record<string, string> = {
  "leetcode.com": "LeetCode",
  "codeforces.com": "Codeforces",
  "kaggle.com": "Kaggle",
  "huggingface.co": "Hugging Face",
  "stackoverflow.com": "Stack Overflow",
  "gitlab.com": "GitLab",
  "dribbble.com": "Dribbble",
  "behance.net": "Behance",
  "figma.com": "Figma",
  "medium.com": "Medium",
  "dev.to": "DEV",
  "hashnode.dev": "Hashnode",
  "substack.com": "Substack",
  "youtube.com": "YouTube",
  "instagram.com": "Instagram",
};

export function linkHost(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

// "LeetCode" for leetcode.com/u/someone, and for a subdomain such as
// someone.medium.com; null for a site not on the list.
export function siteName(url: string) {
  const host = linkHost(url);
  if (!host) return null;
  const site = Object.keys(knownSites).find(
    (known) => host === known || host.endsWith(`.${known}`),
  );
  return site ? knownSites[site] : null;
}

type LinkFields = Pick<
  SeekerProfile,
  "websiteUrl" | "githubUrl" | "linkedinUrl" | "xUrl" | "links"
>;

// Every link on a profile, the fixed ones first, for the portfolio, the CV and
// the person's own profile page.
export function profileLinks(profile: LinkFields | null | undefined) {
  if (!profile) return [];
  return [
    { label: "Website", href: profile.websiteUrl },
    { label: "GitHub", href: profile.githubUrl },
    { label: "LinkedIn", href: profile.linkedinUrl },
    { label: "X", href: profile.xUrl },
    ...profile.links.map((link) => ({ label: link.label, href: link.url })),
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));
}
