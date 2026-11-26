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
    keywords: ["data", "analytics", "sql", "spark", "airflow", "etl", "warehouse"],
  },
  {
    slug: "design",
    title: "Product & Design",
    q: "design",
    tone: "green",
    icon: "pen",
    keywords: ["design", "designer", "product manager", "figma", "ux", "ui/ux"],
  },
  {
    slug: "devops",
    title: "DevOps & Cloud",
    q: "devops",
    tone: "green",
    icon: "cloud",
    keywords: ["devops", "cloud", "aws", "gcp", "azure", "kubernetes", "docker", "sre"],
  },
  {
    slug: "security",
    title: "Security Engineering",
    q: "security",
    tone: "blue",
    icon: "shield",
    keywords: ["security", "appsec", "soc", "pentest", "compliance"],
  },
  {
    slug: "mobile",
    title: "Mobile Development",
    q: "mobile",
    tone: "pink",
    icon: "phone",
    keywords: ["mobile", "android", "ios", "flutter", "react native", "swift", "kotlin"],
  },
  {
    slug: "qa",
    title: "QA & Test Automation",
    q: "qa",
    tone: "pink",
    icon: "check",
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
    keywords: ["machine learning", "ml", "ai", "llm", "nlp", "pytorch", "tensorflow"],
  },
  {
    slug: "fintech",
    title: "Fintech & Payments",
    q: "payments",
    tone: "orange",
    icon: "bank",
    keywords: ["fintech", "payments", "banking", "upi", "lending", "ledger"],
  },
  {
    slug: "fullstack",
    title: "Full-Stack Engineering",
    q: "full-stack",
    tone: "blue",
    icon: "layers",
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
