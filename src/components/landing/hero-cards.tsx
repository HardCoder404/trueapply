import { Banknote, Briefcase, Check, MapPin, Search } from "lucide-react";

import { CompanyMark } from "@/features/jobs/components/company-mark";

const chartPoints = [18, 30, 26, 42, 38, 56, 50, 70, 66, 84];

const verifiedRoles = [
  ["Northwind Labs", "Senior Frontend Engineer"],
  ["Northwind Labs", "Backend Engineer, Payments"],
  ["Northwind Labs", "Data Engineer"],
  ["Verified domain", "Replies in 2 days"],
];

function SkillChart() {
  const width = 240;
  const height = 80;
  const step = width / (chartPoints.length - 1);
  const points = chartPoints.map(
    (value, index) => [index * step, height - (value / 100) * height] as const,
  );
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full" aria-hidden>
      <defs>
        <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f7cff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4f7cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#hero-area)" />
      <path
        d={line}
        fill="none"
        stroke="#3d6dff"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// The tilted card cluster under the hero. Purely illustrative, so the numbers
// mirror the seeded demo roles rather than live data.
export function HeroCards() {
  return (
    <div className="relative left-1/2 mt-12 h-[27rem] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_70%,transparent)] px-5 sm:mt-16 sm:px-8">
      <article className="absolute top-52 right-[calc(50%+40rem)] hidden w-56 -rotate-[12deg] rounded-3xl border border-border bg-card p-5 shadow-lift 2xl:block">
        <p className="font-bold">Reality check</p>
        <ul className="mt-3 space-y-2 text-sm text-foreground/80">
          {["Salary range posted", "Closes in 24 days", "Company domain verified"].map(
            (item) => (
              <li key={item} className="flex items-center gap-2">
                <Check className="size-4 text-success-foreground" strokeWidth={2.5} />
                {item}
              </li>
            ),
          )}
        </ul>
      </article>

      <article className="absolute top-44 right-[calc(50%+27rem)] hidden w-60 -rotate-[9deg] rounded-3xl border border-border bg-card p-5 shadow-lift xl:block">
        <div className="flex items-center gap-3">
          <CompanyMark name="Northwind Labs" />
          <div>
            <p className="font-bold">Northwind Labs</p>
            <p className="text-sm text-foreground/70">3 open roles</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-foreground/75">
          Verified domain · Replies in 2 days
        </p>
      </article>

      <article className="absolute top-24 right-[calc(50%+11rem)] hidden w-80 -rotate-6 rounded-3xl border border-border bg-card p-5 shadow-lift lg:block">
        <p className="text-lg font-bold">Highest-Paying Skills</p>
        <div className="mt-3">
          <SkillChart />
        </div>
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt>React</dt>
            <dd className="font-medium">₹28L – ₹36L</dd>
          </div>
          <div className="flex justify-between">
            <dt>Node.js</dt>
            <dd className="font-medium">₹24L – ₹32L</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-foreground/70">
          <span className="font-semibold text-success-foreground">+12%</span> verified
          roles this month
        </p>
      </article>

      <article className="relative z-10 mx-auto w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-lift sm:p-7">
        <div className="flex items-center gap-4">
          <CompanyMark name="Northwind Labs" size="lg" />
          <div>
            <p className="text-xl font-bold">Northwind Labs</p>
            <p className="mt-0.5 flex items-center gap-1 text-[15px] text-foreground/70">
              <MapPin className="size-4" />
              Bengaluru, India
            </p>
          </div>
        </div>
        <h2 className="mt-6 text-xl font-bold">Senior Frontend Engineer</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">
            Full Time
          </span>
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
            Reality Score 92
          </span>
        </div>
        <ul className="mt-5 space-y-2 text-[15px]">
          <li className="flex items-center gap-2">
            <Briefcase className="size-4 text-foreground/70" />
            Remote friendly
          </li>
          <li className="flex items-center gap-2">
            <Banknote className="size-4 text-foreground/70" />
            ₹28L – ₹36L / year
          </li>
        </ul>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          Own the design system and ship the next version of the dashboard with a small,
          senior team. Hybrid work available.
        </p>
      </article>

      <article className="absolute top-52 left-[calc(50%+40rem)] hidden w-56 rotate-[12deg] rounded-3xl border border-border bg-card p-5 shadow-lift 2xl:block">
        <div className="flex items-center gap-3">
          <CompanyMark name="Northwind Labs" />
          <div>
            <p className="font-bold">Northwind Labs</p>
            <p className="text-sm text-foreground/70">Replied in 2 days</p>
          </div>
        </div>
        <span className="mt-4 inline-flex rounded-full bg-success px-2.5 py-1 text-xs font-medium text-success-foreground">
          Interview scheduled
        </span>
      </article>

      <article className="absolute top-28 left-[calc(50%+11rem)] hidden w-80 rotate-6 rounded-3xl border border-border bg-card p-5 shadow-lift lg:block">
        <Search className="mx-auto size-8" strokeWidth={1.75} />
        <p className="mt-2 text-center text-lg font-bold">Verified This Week</p>
        <ul className="mt-4 space-y-2 text-sm">
          {verifiedRoles.map(([company, role]) => (
            <li key={role} className="flex justify-between gap-3">
              <span className="shrink-0 font-semibold">{company}</span>
              <span className="text-right text-foreground/75">{role}</span>
            </li>
          ))}
        </ul>
      </article>

      <article className="absolute top-48 left-[calc(50%+27rem)] hidden w-60 rotate-[10deg] rounded-3xl border border-border bg-card p-5 shadow-lift xl:block">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-brand text-sm font-bold text-white">
            You
          </span>
          <div>
            <p className="font-bold">Your portfolio</p>
            <p className="text-sm text-foreground/70">Front-End Developer</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
            React 94
          </span>
          <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
            Node.js 68
          </span>
        </div>
      </article>
    </div>
  );
}
