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

import { WaveLines } from "@/components/decor/wave-lines";
import { Button } from "@/components/ui/button";
import {
  jobCategories,
  type CategoryIcon,
  type CategoryTone,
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

export function CategoryGrid({ counts }: { counts: Record<string, number> }) {
  return (
    <section
      id="categories"
      className="relative mx-auto w-full max-w-7xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28"
    >
      <WaveLines
        variant="ribbon"
        id="categories"
        className="absolute top-1/2 -left-48 hidden w-[36rem] -translate-y-1/4 lg:block"
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Explore Careers Across Every Field
        </h2>
        <p className="mt-5 text-[15px] leading-relaxed text-foreground/75 sm:text-base">
          Discover a wide range of roles across every engineering discipline — from
          frontend and data to security and fintech. Find roles that match your skills,
          and see the salary and Reality Score before you apply.
        </p>
      </div>

      <ul className="relative mt-12 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-8">
        {jobCategories.map((category, index) => {
          const Icon = icons[category.icon];
          const count = counts[category.slug] ?? 0;
          return (
            <li
              key={category.slug}
              className={index === 4 ? "lg:[grid-column:2/span_2]" : "lg:col-span-2"}
            >
              <Link
                href={`/jobs?q=${encodeURIComponent(category.q)}`}
                className="gradient-ring flex h-full items-center gap-5 rounded-2xl bg-card p-5 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft"
              >
                <span
                  className={cn(
                    "grid size-[4.5rem] shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_10px_22px_rgb(255_255_255_/_0.35)] sm:size-20",
                    tones[category.tone],
                  )}
                >
                  <Icon className="size-8" strokeWidth={1.75} />
                </span>
                <span className="min-w-0">
                  <span className="block text-lg leading-tight font-bold text-balance">
                    {category.title}
                  </span>
                  <span className="mt-2 block text-[15px] text-foreground/70">
                    {count} Job{count === 1 ? "" : "s"} Available
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-12 flex justify-center">
        <Button asChild size="lg" className="h-13 px-10 text-base">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
