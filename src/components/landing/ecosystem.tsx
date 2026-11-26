import Link from "next/link";

import { Button } from "@/components/ui/button";

const stats = [
  {
    value: "100",
    suffix: "%",
    label: "Of roles show a real salary range before you apply",
  },
  {
    value: "80",
    suffix: "+",
    label: "Reality Score a listing needs to earn the Verified mark",
  },
  {
    value: "7",
    suffix: "d",
    label: "Maximum recruiter reply window before the Slow Responder badge",
  },
  { value: "24/7", suffix: "", label: "AI career coach that knows your verified scores" },
];

export function Ecosystem() {
  return (
    <section
      id="ecosystem"
      className="relative mx-auto w-full max-w-[100rem] scroll-mt-20 px-5 sm:px-8"
    >
      <div className="ink-panel rounded-[2.5rem] px-5 py-14 text-center sm:px-10 sm:py-20 lg:px-14">
        <h2 className="mx-auto max-w-5xl text-2xl font-bold tracking-tight text-balance sm:text-3xl lg:text-[2.5rem] lg:leading-[1.2]">
          We&apos;ve Built A Trusted Ecosystem That Supports{" "}
          <span className="text-gradient">Job Seekers And Recruiters</span> Who Are Done
          With Ghost Jobs — Fast, Reliable, And Honest.
        </h2>

        <dl className="mt-12 grid gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-8 sm:py-10"
            >
              <dd className="order-1 text-5xl font-bold tracking-tight sm:text-6xl">
                {stat.value}
                {stat.suffix && (
                  <span className="ml-1 text-2xl font-medium text-[#a78bfa]">
                    {stat.suffix}
                  </span>
                )}
              </dd>
              <dt className="order-2 mt-4 text-sm leading-relaxed text-white/75">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        <Button asChild size="lg" className="mt-12 h-12 px-9 text-[15px] sm:mt-14">
          <Link href="/register">Join Us Today</Link>
        </Button>
      </div>
    </section>
  );
}
