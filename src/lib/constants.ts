export const siteConfig = {
  name: "TrueApply",
  tagline: "True jobs. True skills. True hiring.",
  description:
    "TrueApply is the trust layer between job seekers and recruiters. Candidates prove skills through real challenges, companies prove their roles are real, and AI keeps both sides honest.",
  url: "https://trueapply.vercel.app",
  locale: "en_IN",
} as const;

export const userRoles = ["seeker", "recruiter"] as const;
export type UserRole = (typeof userRoles)[number];

export const jobStatuses = ["draft", "open", "closed", "archived"] as const;
export type JobStatus = (typeof jobStatuses)[number];

export const applicationStages = [
  "applied",
  "reviewed",
  "shortlisted",
  "interview",
  "offered",
  "rejected",
] as const;
export type ApplicationStage = (typeof applicationStages)[number];

export const challengeTypes = [
  "frontend",
  "backend",
  "data",
  "design",
  "general",
] as const;
export type ChallengeType = (typeof challengeTypes)[number];

export const challengeDifficulties = ["easy", "medium", "hard"] as const;
export type ChallengeDifficulty = (typeof challengeDifficulties)[number];

// "solo" tasks are the candidate's own work. On the "ai_allowed" track any
// tool goes, and the grade is about reviewing what an assistant wrote.
export const challengeModes = ["solo", "ai_allowed"] as const;
export type ChallengeMode = (typeof challengeModes)[number];

// A live round is one short task a company asks a finalist to take in one
// sitting.
export const liveRoundMinutes = 15;
export const liveRoundStages = ["shortlisted", "interview"] as const;

export const companySizes = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;
export type CompanySize = (typeof companySizes)[number];

export const experienceLevels = ["intern", "junior", "mid", "senior", "lead"] as const;
export type ExperienceLevel = (typeof experienceLevels)[number];

export const experienceLevelLabels: Record<ExperienceLevel, string> = {
  intern: "Student or intern",
  junior: "0–2 years",
  mid: "2–5 years",
  senior: "5–10 years",
  lead: "10+ years",
};

// How soon a seeker can start. Hiring in India runs on notice periods.
export const noticePeriods = [
  "immediate",
  "15-days",
  "30-days",
  "60-days",
  "90-days",
] as const;
export type NoticePeriod = (typeof noticePeriods)[number];

export const noticePeriodLabels: Record<NoticePeriod, string> = {
  immediate: "Right away",
  "15-days": "15 days",
  "30-days": "30 days",
  "60-days": "60 days",
  "90-days": "90 days",
};

export function noticeSummary(period: NoticePeriod) {
  return period === "immediate"
    ? "Can start right away"
    : `${noticePeriodLabels[period]} notice`;
}

export const workModes = ["remote", "hybrid", "onsite", "any"] as const;
export type WorkMode = (typeof workModes)[number];

export const workModeLabels: Record<WorkMode, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "In the office",
  any: "No preference",
};

export const industries = [
  "Software",
  "Fintech",
  "E-commerce",
  "Healthcare",
  "Education",
  "Media",
  "Consulting",
  "Other",
] as const;

export const freeMailDomains = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "rediffmail.com",
  "aol.com",
  "yandex.com",
  "zoho.com",
]);

export const realityThresholds = {
  verified: 80,
  likelyReal: 55,
} as const;

export const recruiterResponseWindowDays = 7;
