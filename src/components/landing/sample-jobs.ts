import type { JobWithCompany } from "@/features/jobs/types";

const day = 86_400_000;

type Sample = {
  title: string;
  company: string;
  logo: string;
  industry: string;
  size: string;
  location: string;
  workplace: "on_site" | "hybrid" | "remote";
  salary: [number, number];
  skills: string[];
  score: number;
  description: string;
};

// Made-up roles at made-up companies, each with a logo drawn for it. The landing page shows them, marked as
// examples, only while nobody has published a real role, so a first visitor
// still sees what a listing on TrueApply looks like.
const samples: Sample[] = [
  {
    title: "Frontend Engineer, React",
    company: "Lumen Ledger",
    logo: "/landing/companies/lumen-ledger.svg",
    industry: "Fintech",
    size: "51-200",
    location: "Bengaluru",
    workplace: "hybrid",
    salary: [1_200_000, 1_800_000],
    skills: ["React", "TypeScript", "CSS"],
    score: 88,
    description:
      "Build the invoicing screens small businesses use every day: tables, filters and forms, in React with TypeScript, alongside one designer.",
  },
  {
    title: "Backend Engineer, Node.js",
    company: "Tidepool Health",
    logo: "/landing/companies/tidepool-health.svg",
    industry: "Healthcare",
    size: "11-50",
    location: "Remote, India",
    workplace: "remote",
    salary: [1_500_000, 2_400_000],
    skills: ["Node.js", "Postgres", "Redis"],
    score: 91,
    description:
      "Own the appointment API clinics call all day: Node.js services on Postgres, with queues for reminders and a clear on-call rota.",
  },
  {
    title: "Data Analyst",
    company: "Brightdock",
    logo: "/landing/companies/brightdock.svg",
    industry: "Logistics",
    size: "201-1000",
    location: "Pune",
    workplace: "on_site",
    salary: [800_000, 1_200_000],
    skills: ["SQL", "Python", "Excel"],
    score: 82,
    description:
      "Answer the weekly questions operations asks about late deliveries and routes, in SQL and Python, with a short written summary.",
  },
];

export function sampleJobs(now = Date.now()): JobWithCompany[] {
  return samples.map((sample, index) => {
    const id = `sample-${index + 1}`;
    const posted = new Date(now - (index + 2) * day);
    const job = {
      id,
      slug: id,
      title: sample.title,
      description: sample.description,
      salaryMin: sample.salary[0],
      salaryMax: sample.salary[1],
      location: sample.location,
      workplace: sample.workplace,
      remote: sample.workplace === "remote",
      skills: sample.skills,
      realityScore: sample.score,
      deadline: new Date(now + (24 - index * 4) * day),
      publishedAt: posted,
      createdAt: posted,
      companyId: id,
      company: {
        id,
        name: sample.company,
        domain: null,
        logoUpdatedAt: null,
        logoSrc: sample.logo,
        verified: false,
        size: sample.size,
        industry: sample.industry,
      },
    };
    // Only the fields a job card reads are filled in.
    return job as unknown as JobWithCompany;
  });
}
