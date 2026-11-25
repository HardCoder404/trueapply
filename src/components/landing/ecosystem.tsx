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
      className="mx-auto w-full max-w-7xl scroll-mt-20 px-5 sm:px-8"
    >
      <div className="ink-panel rounded-[2.5rem] px-6 py-16 text-center sm:px-12 sm:py-24">
        <h2 className="mx-auto max-w-4xl text-3xl font-bold tracking-tight text-balance sm:text-5xl sm:leading-[1.15]">
          We&apos;ve Built A Trusted Ecosystem That Supports{" "}
          <span className="text-gradient">Job Seekers And Recruiters</span> Who Are Done
          With Ghost Jobs — Fast, Reliable, And Honest.
        </h2>

        <dl className="mx-auto mt-16 grid max-w-5xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col">
              <dd className="order-1 text-5xl font-bold tracking-tight sm:text-6xl">
                {stat.value}
                {stat.suffix && (
                  <span className="ml-1 text-3xl font-medium text-[#a78bfa]">
                    {stat.suffix}
                  </span>
                )}
              </dd>
              <dt className="order-2 mt-3 text-[15px] leading-relaxed text-white/75">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        <Button asChild size="lg" className="mt-14 h-13 px-10 text-base">
          <Link href="/register">Join Us Today</Link>
        </Button>
      </div>
    </section>
  );
}
