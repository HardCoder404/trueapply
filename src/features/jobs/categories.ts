export type CategoryTone = "blue" | "orange" | "purple" | "green" | "pink";

export type CategoryIcon =
  | "code"
  | "server"
  | "chart"
  | "pen"
  | "cloud"
  | "shield"
  | "phone"
  | "check"
  | "brain"
  | "bank"
  | "layers";

export type JobCategory = {
  slug: string;
  title: string;
  q: string;
  tone: CategoryTone;
  icon: CategoryIcon;
  blurb: string;
  skills: string[];
  keywords: string[];
};

// The landing-page category grid. Counts come from the open board: a role
// belongs to a category when its title or skills mention one of the keywords.
export const jobCategories: JobCategory[] = [
  {
    slug: "frontend",
    title: "Frontend Engineering",
    q: "frontend",
    tone: "blue",
    icon: "code",
    blurb: "Interfaces people touch every day, from design systems to performance work.",
    skills: ["React", "TypeScript", "Next.js"],
    keywords: [
      "frontend",
      "front-end",
      "front end",
      "react",
      "vue",
      "angular",
      "next.js",
    ],
  },
  {
    slug: "backend",
    title: "Backend & APIs",
    q: "backend",
    tone: "orange",
    icon: "server",
    blurb: "The services, queues and APIs that keep a product running under load.",
    skills: ["Node.js", "Go", "PostgreSQL"],
    keywords: [
      "backend",
      "back-end",
      "api",
      "node",
      "node.js",
      "go",
      "java",
      "django",
      "rails",
    ],
  },
  {
    slug: "data",
    title: "Data & Analytics",
    q: "data",
    tone: "purple",
    icon: "chart",
    blurb: "Pipelines, warehouses and the analysis behind real decisions.",
    skills: ["SQL", "Spark", "Airflow"],
    keywords: ["data", "analytics", "sql", "spark", "airflow", "etl", "warehouse"],
  },
  {
    slug: "design",
    title: "Product & Design",
    q: "design",
    tone: "green",
    icon: "pen",
    blurb:
      "Shape the product itself: research, flows, prototypes and the calls behind them.",
    skills: ["Figma", "UX research", "Prototyping"],
    keywords: ["design", "designer", "product manager", "figma", "ux", "ui/ux"],
  },
  {
    slug: "devops",
    title: "DevOps & Cloud",
    q: "devops",
    tone: "green",
    icon: "cloud",
    blurb: "Infrastructure, deploys and reliability across the big cloud platforms.",
    skills: ["AWS", "Kubernetes", "Terraform"],
    keywords: ["devops", "cloud", "aws", "gcp", "azure", "kubernetes", "docker", "sre"],
  },
  {
    slug: "security",
    title: "Security Engineering",
    q: "security",
    tone: "blue",
    icon: "shield",
    blurb: "Find and fix the weak spots before anyone else does.",
    skills: ["AppSec", "Pentesting", "SOC"],
    keywords: ["security", "appsec", "soc", "pentest", "compliance"],
  },
  {
    slug: "mobile",
    title: "Mobile Development",
    q: "mobile",
    tone: "pink",
    icon: "phone",
    blurb: "Native and cross-platform apps for the phones people actually carry.",
    skills: ["Flutter", "Kotlin", "Swift"],
    keywords: ["mobile", "android", "ios", "flutter", "react native", "swift", "kotlin"],
  },
  {
    slug: "qa",
    title: "QA & Test Automation",
    q: "qa",
    tone: "pink",
    icon: "check",
    blurb: "Test automation and release confidence for teams that ship often.",
    skills: ["Playwright", "Cypress", "Selenium"],
    keywords: [
      "qa",
      "test",
      "testing",
      "automation",
      "playwright",
      "cypress",
      "selenium",
    ],
  },
  {
    slug: "ml",
    title: "Machine Learning & AI",
    q: "machine learning",
    tone: "purple",
    icon: "brain",
    blurb: "Models, evaluation and the plumbing that gets them into production.",
    skills: ["PyTorch", "LLMs", "NLP"],
    keywords: ["machine learning", "ml", "ai", "llm", "nlp", "pytorch", "tensorflow"],
  },
  {
    slug: "fintech",
    title: "Fintech & Payments",
    q: "payments",
    tone: "orange",
    icon: "bank",
    blurb: "Payments, ledgers and lending systems where correctness is everything.",
    skills: ["UPI", "Ledgers", "KYC"],
    keywords: ["fintech", "payments", "banking", "upi", "lending", "ledger"],
  },
  {
    slug: "fullstack",
    title: "Full-Stack Engineering",
    q: "full-stack",
    tone: "blue",
    icon: "layers",
    blurb: "Own a feature end to end, from the database to the browser.",
    skills: ["TypeScript", "React", "Node.js"],
    keywords: ["full-stack", "fullstack", "full stack", "typescript"],
  },
];

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const matchers = jobCategories.map((category) => ({
  slug: category.slug,
  pattern: new RegExp(`\\b(?:${category.keywords.map(escape).join("|")})\\b`, "i"),
}));

export function countByCategory(jobs: Array<{ title: string; skills: string[] }>) {
  const counts: Record<string, number> = {};
  for (const { slug } of matchers) counts[slug] = 0;
  for (const job of jobs) {
    const haystack = `${job.title} ${job.skills.join(" ")}`;
    for (const { slug, pattern } of matchers) {
      if (pattern.test(haystack)) counts[slug] += 1;
    }
  }
  return counts;
}
