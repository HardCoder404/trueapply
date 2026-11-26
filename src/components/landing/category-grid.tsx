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

// Gradient plus a glossy inner highlight and a glow in the same colour.
const tones: Record<CategoryTone, string> = {
  blue: "from-[#9ab8ff] to-[#3d6dff] shadow-[inset_0_12px_26px_rgb(255_255_255_/_0.35),0_24px_44px_-18px_rgb(61_109_255_/_0.6)]",
  orange:
    "from-[#ffd29a] to-[#ff9a3d] shadow-[inset_0_12px_26px_rgb(255_255_255_/_0.35),0_24px_44px_-18px_rgb(255_154_61_/_0.6)]",
  purple:
    "from-[#d4a9ff] to-[#8b4dff] shadow-[inset_0_12px_26px_rgb(255_255_255_/_0.35),0_24px_44px_-18px_rgb(139_77_255_/_0.6)]",
  green:
    "from-[#9af0c4] to-[#1fb56f] shadow-[inset_0_12px_26px_rgb(255_255_255_/_0.35),0_24px_44px_-18px_rgb(31_181_111_/_0.6)]",
  pink: "from-[#f6c2ff] to-[#d77bff] shadow-[inset_0_12px_26px_rgb(255_255_255_/_0.35),0_24px_44px_-18px_rgb(215_123_255_/_0.6)]",
};

// Two tiles per row on phones, three on tablets and six on desktops. Eleven
// disciplines never divide evenly, so the leftover row is centred by hand: the
// odd tile on phones, the last pair on tablets, the second row of five on
// desktops. Arbitrary grid-column values are kept apart from col-span at the
// same breakpoint because tailwind-merge does not reconcile the two.
const placement = (index: number) =>
  index === 10
    ? "[grid-column:2/span_2] sm:[grid-column:auto/span_2]"
    : index === 9
      ? "col-span-2 sm:[grid-column:2/span_2] lg:[grid-column:auto/span_2]"
      : index === 6
        ? "col-span-2 lg:[grid-column:2/span_2]"
        : "col-span-2";

export function CategoryGrid({ counts }: { counts: Record<string, number> }) {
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

      <ul className="relative mx-auto mt-14 grid max-w-6xl grid-cols-4 gap-x-3 gap-y-10 sm:grid-cols-6 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-12">
        {jobCategories.map((category, index) => {
          const Icon = icons[category.icon];
          const count = counts[category.slug] ?? 0;
          return (
            <li
              key={category.slug}
              className={cn("flex justify-center", placement(index))}
            >
              <Link
                href={`/jobs?q=${encodeURIComponent(category.q)}`}
                className="group flex w-full flex-col items-center rounded-3xl text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <span
                  className={cn(
                    "grid size-28 place-items-center rounded-[2rem] bg-gradient-to-br text-white transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:-rotate-3 sm:size-32 lg:size-36",
                    tones[category.tone],
                  )}
                >
                  <Icon className="size-11 lg:size-12" strokeWidth={1.5} />
                </span>
                <span className="mt-5 text-[17px] leading-tight font-bold text-balance">
                  {category.title}
                </span>
                <span className="mt-1.5 text-sm text-foreground/70">
                  {count} Job{count === 1 ? "" : "s"} Available
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-14 flex justify-center">
        <Button asChild size="lg" className="h-12 px-9 text-[15px]">
          <Link href="/jobs">Explore All</Link>
        </Button>
      </div>
    </section>
  );
}
