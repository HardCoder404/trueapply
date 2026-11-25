import { Briefcase, Globe, Rocket } from "lucide-react";
import Link from "next/link";

import { WaveLines } from "@/components/decor/wave-lines";
import { Button } from "@/components/ui/button";
import { CompanyMark } from "@/features/jobs/components/company-mark";

const points = [
  {
    icon: Rocket,
    text: "Build your profile to showcase real skills, not just job titles",
  },
  {
    icon: Briefcase,
    text: "Discover high-quality opportunities that match your potential",
  },
  { icon: Globe, text: "Connect with verified employers who reply within seven days" },
];

export function NextLevel() {
  return (
    <section id="how-it-works" className="ink-panel scroll-mt-20">
      <WaveLines
        variant="fan"
        id="next-level"
        className="absolute -bottom-40 -left-24 w-[34rem] opacity-60 sm:w-[44rem]"
      />
      <div className="relative mx-auto grid w-full max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-center lg:gap-10">
        <div className="relative order-2 flex flex-col gap-4 lg:order-1 lg:block lg:h-[26rem]">
          <article className="rounded-3xl bg-card p-6 text-foreground shadow-lift lg:absolute lg:top-0 lg:left-0 lg:w-80">
            <div className="flex items-center gap-3">
              <CompanyMark name="Northwind Labs" />
              <div>
                <p className="text-lg font-bold">Northwind Labs</p>
                <p className="text-sm text-foreground/70">Bengaluru, India</p>
              </div>
            </div>
            <p className="mt-5 text-lg font-bold">Data Engineer</p>
            <div className="mt-2 flex gap-2">
              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium">
                Full Time
              </span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                Reality 85
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-foreground/75">
              Own the warehouse and the pipelines that feed every dashboard. Experience
              with Airflow and dbt required.
            </p>
          </article>

          <article className="rounded-3xl bg-card p-6 text-foreground shadow-lift lg:absolute lg:bottom-0 lg:left-[28%] lg:w-[22rem]">
            <p className="text-lg font-bold">Senior Frontend Engineer</p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-brand text-xs font-bold text-white">
                  You
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">Challenge</p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                    <div className="h-1.5 w-[94%] rounded-full bg-brand" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CompanyMark name="Northwind Labs" className="size-10 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">Reply</p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                    <div className="h-1.5 w-[60%] rounded-full bg-brand" />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <span className="rounded-full bg-success px-3 py-1 text-sm font-medium text-success-foreground">
                Interview
              </span>
            </div>
          </article>
        </div>

        <div className="order-1 lg:order-2">
          <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
            Next-Level Opportunities,
            <br />
            <span className="text-gradient">All In One Place</span>
          </h2>
          <ul className="mt-8 space-y-5">
            {points.map((point) => {
              const Icon = point.icon;
              return (
                <li
                  key={point.text}
                  className="flex items-center gap-3 text-[15px] sm:text-base"
                >
                  <Icon className="size-5 shrink-0" strokeWidth={1.75} />
                  {point.text}
                </li>
              );
            })}
          </ul>
          <Button asChild size="lg" className="mt-10 h-13 px-10 text-base">
            <Link href="/jobs">Start Exploring Now</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
