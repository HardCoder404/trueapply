import { ArrowRight, BadgeCheck, Briefcase, Clock, Globe, Rocket } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

const steps = [
  {
    icon: Rocket,
    title: "Prove skills, not keywords",
    text: "A short graded challenge puts a score on your profile that recruiters see first.",
  },
  {
    icon: Briefcase,
    title: "Apply to roles scored for realness",
    text: "Every listing shows the salary and a Reality Score before you spend a minute on it.",
  },
  {
    icon: Globe,
    title: "Hear back within seven days",
    text: "Verified employers reply inside a week, so no application disappears into a black hole.",
  },
];

const chip =
  "absolute hidden items-center gap-2 rounded-full bg-[#1b1b23] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_24px_48px_-16px_rgb(0_0_0_/_0.7)] ring-1 ring-white/15 animate-float motion-reduce:animate-none sm:flex";

// Flat MacBook Pro frame from PommePlate (CC0) with the job board on its screen,
// plus a few product chips floating around it. The screen rect is 3072x1920,
// the same 16:10 as the capture.
function Laptop() {
  return (
    <div className="relative mx-auto w-full max-w-[46rem]">
      <div
        aria-hidden
        className="absolute inset-x-[12%] top-[8%] h-[84%] rounded-full bg-[#7c5cff] opacity-40 blur-3xl"
      />
      <svg
        viewBox="0 0 3910 2236"
        role="img"
        aria-label="The TrueApply job board open on a laptop"
        className="relative w-full"
      >
        <g transform="translate(365 0)">
          <rect width="3181" height="2232" rx="94" fill="#9d9d9d" />
          <rect x="12" y="11" width="3158" height="2209" rx="84" fill="#4d4d4d" />
          <rect x="24" y="23" width="3134" height="2185" rx="74" fill="#343434" />
          <image
            href="/decor/laptop-screen.webp"
            x="54"
            y="95"
            width="3072"
            height="1920"
            preserveAspectRatio="xMidYMin slice"
          />
          <path
            fill="#3e3e3e"
            d="M24 2072h3134v62a74 74 0 0 1-74 74H98a74 74 0 0 1-74-74z"
          />
          <circle cx="1589.5" cy="83.5" r="11.5" fill="#3e3e3e" />
        </g>
        <g transform="translate(0 2119)">
          <path
            fill="#838383"
            d="M0 65h3910c-86 34-201 52-346 52H350C203 117 86 100 0 65z"
          />
          <rect width="3910" height="65" fill="#9d9d9d" />
          <path fill="#747373" d="M1682 0h547c0 21-21 43-39 43h-469c-18 0-39-22-39-43z" />
        </g>
      </svg>

      <div aria-hidden className={`${chip} top-[3%] -right-[2%]`}>
        <BadgeCheck className="size-5 text-[#4ade80]" aria-hidden />
        Verified employer
      </div>
      <div
        aria-hidden
        className={`${chip} top-[38%] -left-[2%] w-48 flex-col items-stretch gap-2 rounded-2xl px-4 py-3`}
        style={{ animationDelay: "-2.5s" }}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="text-white/75">Reality Score</span>
          <span>92/100</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/15">
          <div className="h-full w-[92%] rounded-full bg-brand" />
        </div>
      </div>
      <div
        aria-hidden
        className={`${chip} right-[4%] bottom-[14%]`}
        style={{ animationDelay: "-5s" }}
      >
        <Clock className="size-5 text-[#c4b5fd]" aria-hidden />
        Replied in 2 days
      </div>
    </div>
  );
}

export function NextLevel() {
  return (
    <section id="how-it-works" className="ink-panel scroll-mt-20">
      <div className="relative mx-auto grid w-full max-w-[100rem] gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-center lg:gap-10">
        <div className="order-2 lg:order-1">
          <Laptop />
        </div>

        <div className="order-1 lg:order-2">
          <p className="text-sm font-semibold tracking-[0.2em] text-white/60 uppercase">
            How it works
          </p>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Next-Level Opportunities,
            <br />
            <span className="text-gradient">All In One Place</span>
          </h2>
          <ol className="mt-10 space-y-7">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex gap-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div>
                    <p className="text-lg font-bold">{step.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-white/70">
                      {step.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Button asChild size="lg" className="h-12 px-9 text-[15px]">
              <Link href="/jobs">Start Exploring Now</Link>
            </Button>
            <Link
              href="/register?role=recruiter"
              className="tap-target inline-flex items-center gap-1.5 text-[15px] font-semibold text-white/80 transition-colors hover:text-white"
            >
              Hiring? Post a role
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
