import {
  ArrowUpRight,
  BadgeCheck,
  Brain,
  ChartColumn,
  Cloud,
  CodeXml,
  Landmark,
  Layers,
  PenTool,
  Server,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  jobCategories,
  type CategoryIcon,
  type CategoryTone,
  type JobCategory,
} from "@/features/jobs/categories";
import { cn } from "@/lib/utils";

const icons: Record<CategoryIcon, typeof CodeXml> = {
  code: CodeXml,
  server: Server,
  chart: ChartColumn,
  pen: PenTool,
  cloud: Cloud,
  shield: ShieldCheck,
  phone: Smartphone,
  check: BadgeCheck,
  brain: Brain,
  bank: Landmark,
  layers: Layers,
};

// Per tone: the icon tile gradient, the blurred wash in the card corner and
// the tint of the skill chips.
const tones: Record<CategoryTone, { tile: string; wash: string; chip: string }> = {
  blue: {
    tile: "from-[#9ab8ff] to-[#3d6dff]",
    wash: "bg-[#3d6dff]",
    chip: "bg-[#edf2ff] text-[#2f55d4]",
  },
  orange: {
    tile: "from-[#ffd29a] to-[#ff9a3d]",
    wash: "bg-[#ff9a3d]",
    chip: "bg-[#fff1e3] text-[#c2590e]",
  },
  purple: {
    tile: "from-[#d4a9ff] to-[#8b4dff]",
    wash: "bg-[#8b4dff]",
    chip: "bg-[#f3ecff] text-[#6b35d6]",
  },
  green: {
    tile: "from-[#9af0c4] to-[#1fb56f]",
    wash: "bg-[#1fb56f]",
    chip: "bg-[#e5f8ee] text-[#15834f]",
  },
  pink: {
    tile: "from-[#f6c2ff] to-[#d77bff]",
    wash: "bg-[#d77bff]",
    chip: "bg-[#fbeeff] text-[#a53fd1]",
  },
};

const cardLink =
  "group gradient-ring relative flex h-full flex-col overflow-hidden bg-card outline-none transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/40";

function jobsAvailable(count: number) {
  return `${count === 1 ? "Job" : "Jobs"} Available`;
}

function SkillChips({ category, large }: { category: JobCategory; large?: boolean }) {
  return (
    <ul className="relative flex flex-wrap gap-1.5">
      {category.skills.map((skill) => (
        <li
          key={skill}
          className={cn(
            "rounded-full font-medium",
            large ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs",
            tones[category.tone].chip,
          )}
        >
          {skill}
        </li>
      ))}
    </ul>
  );
}

function FeaturedCategory({ category, count }: { category: JobCategory; count: number }) {
  const Icon = icons[category.icon];
  const tone = tones[category.tone];
  return (
    <Link
      href={`/jobs?q=${encodeURIComponent(category.q)}`}
      className={cn(cardLink, "rounded-[2rem] p-7 sm:p-9")}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-24 -left-24 size-80 rounded-full opacity-[0.16] blur-3xl transition-opacity duration-300 group-hover:opacity-30",
          tone.wash,
        )}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-20 -bottom-28 size-72 rounded-full bg-[#c77dff] opacity-[0.12] blur-3xl"
      />
      <Icon
        aria-hidden
        className="pointer-events-none absolute -right-8 -bottom-8 size-52 rotate-12 text-foreground/[0.05] sm:size-64"
        strokeWidth={0.9}
      />

      <div className="relative flex items-start justify-between gap-4">
        <span
          className={cn(
            "grid size-[4.5rem] shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_10px_22px_rgb(255_255_255_/_0.35)] sm:size-20",
            tone.tile,
          )}
        >
          <Icon className="size-8" strokeWidth={1.75} />
        </span>
        <span className="rounded-full bg-success px-3 py-1.5 text-xs font-semibold text-success-foreground">
          {count > 0 ? "Most open roles" : "Start here"}
        </span>
      </div>

      <h3 className="relative mt-8 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        {category.title}
      </h3>
      <p className="relative mt-3 max-w-md text-[15px] leading-relaxed text-foreground/75">
        {category.blurb}
      </p>
      <p className="relative mt-8 flex items-baseline gap-2">
        <span className="text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
          {count}
        </span>
        <span className="text-sm text-foreground/70">{jobsAvailable(count)}</span>
      </p>

      <div className="relative mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
        <SkillChips category={category} large />
        <span className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white shadow-glow">
          Browse roles
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}

function CategoryCard({ category, count }: { category: JobCategory; count: number }) {
  const Icon = icons[category.icon];
  const tone = tones[category.tone];
  // Phones get the icon beside the text; from sm up the card stacks with the
  // arrow pinned to the corner.
  return (
    <Link
      href={`/jobs?q=${encodeURIComponent(category.q)}`}
      className={cn(
        cardLink,
        "grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-[1.75rem] p-5 sm:flex sm:flex-col sm:items-stretch sm:gap-0 sm:p-6",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-14 -right-14 size-44 rounded-full opacity-[0.14] blur-3xl transition-opacity duration-300 group-hover:opacity-30",
          tone.wash,
        )}
      />

      <span
        className={cn(
          "relative grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]",
          tone.tile,
        )}
      >
        <Icon className="size-6" strokeWidth={1.75} />
      </span>

      <span className="relative min-w-0 sm:mt-10">
        <h3 className="text-lg leading-snug font-bold text-balance">{category.title}</h3>
        <p className="mt-1 text-sm text-foreground/70 sm:mt-1.5">
          <span className="mr-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {count}
          </span>
          {jobsAvailable(count)}
        </p>
      </span>

      <span className="relative grid size-10 place-items-center self-start rounded-full border border-border text-foreground/60 transition-colors duration-300 group-hover:border-transparent group-hover:bg-brand group-hover:text-white sm:absolute sm:top-6 sm:right-6">
        <ArrowUpRight className="size-4" />
      </span>

      <div className="col-span-3 sm:col-auto sm:mt-auto sm:pt-9">
        <SkillChips category={category} />
      </div>
    </Link>
  );
}

export function CategoryGrid({ counts }: { counts: Record<string, number> }) {
  const countOf = (category: JobCategory) => counts[category.slug] ?? 0;
  // The busiest discipline takes the big card; ties keep the list order.
  const featured = jobCategories.reduce((best, category) =>
    countOf(category) > countOf(best) ? category : best,
  );
  const rest = jobCategories.filter((category) => category !== featured);

  return (
    <section
      id="categories"
      className="relative mx-auto w-full max-w-[100rem] scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="relative mx-auto max-w-2xl text-center">
        <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Explore Careers Across <span className="text-gradient">Every Field</span>
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          Discover a wide range of roles across every engineering discipline — from
          frontend and data to security and fintech. Find roles that match your skills,
          and see the salary and Reality Score before you apply.
        </p>
      </div>

      <ul className="relative mt-12 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12">
        <li className="sm:col-span-2 lg:col-span-6 lg:row-span-2">
          <FeaturedCategory category={featured} count={countOf(featured)} />
        </li>
        {rest.map((category, index) => (
          <li
            key={category.slug}
            className={index < 4 ? "lg:col-span-3" : "lg:col-span-4"}
          >
            <CategoryCard category={category} count={countOf(category)} />
          </li>
        ))}
      </ul>

      <div className="mt-12 flex justify-center">
        <Button asChild size="lg" className="h-12 px-9 text-[15px]">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
