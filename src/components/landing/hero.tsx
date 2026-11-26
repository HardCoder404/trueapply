import { MapPin, Search } from "lucide-react";

import { WaveArt } from "@/components/decor/wave-art";
import { Button } from "@/components/ui/button";

import { HeroCards } from "./hero-cards";

const avatars = [
  { initials: "AR", tone: "from-[#6f8cff] to-[#3d5cff]" },
  { initials: "PS", tone: "from-[#ffb36b] to-[#ff7a3d]" },
  { initials: "MK", tone: "from-[#c47dff] to-[#8b4dff]" },
  { initials: "SN", tone: "from-[#5fe3a1] to-[#1fb56f]" },
  { initials: "RJ", tone: "from-[#ff9ad5] to-[#f0588f]" },
];

export function Hero() {
  return (
    <section className="relative -mt-16 overflow-hidden pt-16 lg:-mt-[4.5rem] lg:pt-[4.5rem]">
      <WaveArt
        variant="hero"
        eager
        sizes="(min-width: 1536px) 38rem, (min-width: 1024px) 32rem, 24rem"
        className="absolute top-0 left-0 w-[18rem] sm:w-[24rem] lg:w-[32rem] 2xl:w-[38rem]"
      />
      <WaveArt
        variant="crest"
        sizes="24rem"
        className="absolute top-[54%] -right-12 hidden w-[18rem] lg:block xl:w-[22rem]"
      />

      <div className="relative mx-auto w-full max-w-[100rem] px-5 pt-12 sm:px-8 sm:pt-20 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-[2.5rem] leading-[1.06] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] xl:text-[4rem]">
            Your Next Job Is
            <br />
            Just <span className="text-gradient-hero">One Click</span> Away
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-foreground/75 sm:text-base lg:text-[17px]">
            Find opportunities that match your passion, not just your resume. Let&apos;s
            build the career you deserve — starting today.
          </p>
        </div>

        <form
          action="/jobs"
          method="get"
          role="search"
          className="mx-auto mt-10 flex max-w-3xl flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-0">
            <Search className="size-5 shrink-0 text-foreground/70" />
            <span className="sr-only">Job title or keyword</span>
            <input
              name="q"
              placeholder="Job Title or Keyword"
              autoComplete="off"
              className="h-11 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
            />
          </label>
          <span aria-hidden className="hidden h-7 w-px bg-border sm:block" />
          <label className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-4">
            <MapPin className="size-5 shrink-0 text-foreground/70" />
            <span className="sr-only">Location</span>
            <input
              name="location"
              placeholder="Location"
              autoComplete="off"
              className="h-11 w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
            />
          </label>
          <Button
            type="submit"
            size="lg"
            className="h-12 px-8 text-[15px] sm:h-13 sm:px-9"
          >
            Search
          </Button>
        </form>

        <div className="mt-10 flex flex-col items-center gap-3">
          <div className="flex -space-x-3">
            {avatars.map((avatar) => (
              <span
                key={avatar.initials}
                aria-hidden
                className={`grid size-10 place-items-center rounded-full bg-gradient-to-br ${avatar.tone} text-xs font-bold text-white ring-[3px] ring-background`}
              >
                {avatar.initials}
              </span>
            ))}
          </div>
          <p className="text-sm text-foreground/80">
            Trusted By{" "}
            <strong className="font-bold text-foreground">
              job seekers and recruiters
            </strong>{" "}
            who are done with ghost jobs
          </p>
        </div>

        <HeroCards />
      </div>
    </section>
  );
}
