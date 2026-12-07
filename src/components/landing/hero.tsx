import { WaveArt } from "@/components/decor/wave-art";
import { Button } from "@/components/ui/button";
import { SearchFields } from "@/features/jobs/components/search-fields";

import { HeroCards } from "./hero-cards";

// Stock portraits (Unsplash licence), standing in for the people the line
// below talks about.
const avatars = [1, 2, 3, 4, 5].map((n) => `/landing/people/person-${n}.jpg`);

export function Hero() {
  return (
    <section className="relative -mt-16 overflow-x-clip pt-16 lg:-mt-[4.5rem] lg:pt-[4.5rem]">
      <WaveArt
        variant="hero"
        eager
        sizes="(min-width: 1536px) 38rem, (min-width: 1024px) 32rem, 24rem"
        className="absolute top-0 left-0 w-[18rem] sm:w-[24rem] lg:w-[32rem] 2xl:w-[38rem]"
      />
      <WaveArt
        variant="crest"
        sizes="34rem"
        className="absolute top-[26%] -right-16 hidden w-[28rem] lg:block xl:w-[34rem]"
      />

      <div className="relative mx-auto w-full max-w-[100rem] px-5 pt-12 sm:px-8 sm:pt-20 lg:pt-24">
        <div className="mx-auto max-w-5xl text-center">
          <h1 className="text-[2.5rem] leading-[1.06] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] xl:text-[4rem]">
            Get Hired For What You Can Do,
            <br />
            <span className="text-gradient-hero">Not What Your Resume Says</span>
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-pretty text-foreground/75 sm:text-base lg:text-[17px]">
            Apply to roles that show their salary and Reality Score, prove your skills in
            a graded challenge and hear back within a week. Hiring? Post a verified role
            and get applicants ranked by proven skill.
          </p>
        </div>

        <form
          action="/jobs"
          method="get"
          role="search"
          className="mx-auto mt-10 flex max-w-3xl flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5"
        >
          <SearchFields />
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
            {avatars.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element -- small same-origin photos, already sized
              <img
                key={src}
                src={src}
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-full bg-muted object-cover ring-[3px] ring-background"
              />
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
