import {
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

const tones: Record<CategoryTone, string> = {
  blue: "from-[#9ab8ff] to-[#3d6dff]",
  orange: "from-[#ffd29a] to-[#ff9a3d]",
  purple: "from-[#d4a9ff] to-[#8b4dff]",
  green: "from-[#9af0c4] to-[#1fb56f]",
  pink: "from-[#f6c2ff] to-[#d77bff]",
};

const rows = [jobCategories.slice(0, 6), jobCategories.slice(6)];

function CategoryPill({
  category,
  count,
  hidden,
}: {
  category: JobCategory;
  count: number;
  hidden?: boolean;
}) {
  const Icon = icons[category.icon];
  return (
    <Link
      href={`/jobs?q=${encodeURIComponent(category.q)}`}
      tabIndex={hidden ? -1 : undefined}
      className="group gradient-ring flex items-center gap-4 rounded-full bg-card py-2.5 pr-7 pl-2.5 shadow-soft transition-[transform,box-shadow] duration-300 outline-none hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <span
        className={cn(
          "grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)] transition-transform duration-300 group-hover:scale-105",
          tones[category.tone],
        )}
      >
        <Icon className="size-6" strokeWidth={1.75} />
      </span>
      <span className="whitespace-nowrap">
        <span className="block text-[17px] leading-tight font-bold">
          {category.title}
        </span>
        <span className="mt-1 block text-sm text-foreground/70">
          {count} Job{count === 1 ? "" : "s"} Available
        </span>
      </span>
    </Link>
  );
}

// One strip. The track holds the row three times so it is always wider than
// the viewport, slides by exactly one copy, and pauses while the pointer or
// keyboard focus is on it. Only the first copy is exposed to assistive tech.
function Strip({
  categories,
  counts,
  reverse,
  duration,
}: {
  categories: JobCategory[];
  counts: Record<string, number>;
  reverse?: boolean;
  duration: string;
}) {
  return (
    <div className="overflow-x-clip [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] py-3 motion-reduce:overflow-x-auto">
      <div
        className={cn(
          "flex w-max animate-marquee focus-within:[animation-play-state:paused] hover:[animation-play-state:paused] motion-reduce:animate-none",
          reverse && "[animation-direction:reverse]",
        )}
        style={{ animationDuration: duration }}
      >
        {[0, 1, 2].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy > 0 || undefined}
            className="flex shrink-0 gap-4 pr-4 sm:gap-5 sm:pr-5"
          >
            {categories.map((category) => (
              <li key={category.slug}>
                <CategoryPill
                  category={category}
                  count={counts[category.slug] ?? 0}
                  hidden={copy > 0}
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function CategoryGrid({ counts }: { counts: Record<string, number> }) {
  return (
    <section id="categories" className="relative scroll-mt-20 py-20 sm:py-28">
      <div className="relative mx-auto max-w-2xl px-5 text-center sm:px-8">
        <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Explore Careers Across <span className="text-gradient">Every Field</span>
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
          Discover a wide range of roles across every engineering discipline — from
          frontend and data to security and fintech. Find roles that match your skills,
          and see the salary and Reality Score before you apply.
        </p>
      </div>

      <div className="relative mt-12 sm:mt-14">
        <Strip categories={rows[0]} counts={counts} duration="70s" />
        <Strip categories={rows[1]} counts={counts} duration="60s" reverse />
      </div>

      <div className="mt-12 flex justify-center sm:mt-14">
        <Button asChild size="lg" className="h-12 px-9 text-[15px]">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
