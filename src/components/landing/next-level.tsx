import { Briefcase, Globe, Rocket } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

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

// Flat MacBook Pro frame from PommePlate (CC0) with the job board on its screen.
// The screen rect is 3072x1920, the same 16:10 as the capture.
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
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Next-Level Opportunities,
            <br />
            <span className="text-gradient">All In One Place</span>
          </h2>
          <ul className="mt-8 space-y-5">
            {points.map((point) => {
              const Icon = point.icon;
              return (
                <li key={point.text} className="flex items-center gap-3 text-[15px]">
                  <Icon className="size-5 shrink-0" strokeWidth={1.75} />
                  {point.text}
                </li>
              );
            })}
          </ul>
          <Button asChild size="lg" className="mt-10 h-12 px-9 text-[15px]">
            <Link href="/jobs">Start Exploring Now</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
