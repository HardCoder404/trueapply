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

export const categoryMatchers = jobCategories.map((category) => {
  const words = category.keywords.map(escape).join("|");
  return {
    slug: category.slug,
    q: category.q,
    pattern: new RegExp(`\\b(?:${words})\\b`, "i"),
    // The same alternation for Postgres, which spells word boundaries \m and \M.
    sqlPattern: `\\m(?:${words})\\M`,
  };
});

export type CategoryMatcher = (typeof categoryMatchers)[number];
export type CategoryDoc = { title: string; skills: string[] };

// A role belongs to a category when one of its keywords appears as a word in
// the title or skills, or the category's own search term does. Descriptions
// are left out on purpose: a backend role that mentions "the frontend team"
// is not a frontend role. /jobs?q=<term> applies the same rule, so the grid
// counts, the suggestion counts and the board agree.
export function inCategory(matcher: CategoryMatcher, job: CategoryDoc) {
  const text = `${job.title} ${job.skills.join(" ")}`;
  return matcher.pattern.test(text) || text.toLowerCase().includes(matcher.q);
}

export function countByCategory(jobs: CategoryDoc[]) {
  const counts: Record<string, number> = {};
  for (const matcher of categoryMatchers)
    counts[matcher.slug] = jobs.filter((job) => inCategory(matcher, job)).length;
  return counts;
}
