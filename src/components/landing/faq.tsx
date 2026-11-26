import { Minus, Plus } from "lucide-react";
import Link from "next/link";

import { WaveArt } from "@/components/decor/wave-art";
import { siteConfig } from "@/lib/constants";

const questions = [
  {
    q: `How do I apply for a job on ${siteConfig.name}?`,
    a: `Sign up for a free account, add the skills you want to be judged on, and open any role. Each role comes with short, timed challenges graded on the spot. Once one is graded you apply with that score attached, and the company sees it before anything else.`,
  },
  {
    q: "What is a Reality Score?",
    a: "A 0 to 100 score for the listing itself. Salary disclosure, a verified company domain, a specific description, a real deadline and the recruiter's reply record all add points. Listings over 80 earn the Verified mark; the breakdown is public on every role.",
  },
  {
    q: "Do I need a resume?",
    a: "Not to apply. Your verified scores and public portfolio carry the application, and companies see them before anything else. You can add a resume link to your profile for recruiters who want the full history, and print a CV from your portfolio that carries your verified scores.",
  },
  {
    q: "What happens if a recruiter never replies?",
    a: "Every application tracks the first response. A company that leaves applicants waiting beyond seven days wears a Slow Responder badge on all of its listings until it catches up.",
  },
  {
    q: "Is it free?",
    a: `Yes. Creating an account, taking challenges and applying are free for job seekers, and posting verified roles is free for companies while ${siteConfig.name} is in its early days.`,
  },
];

export function Faq() {
  return (
    <section id="faq" className="relative scroll-mt-20 overflow-hidden">
      <WaveArt
        variant="crest"
        sizes="22rem"
        className="absolute -top-10 -right-10 hidden w-[18rem] sm:block lg:w-[22rem]"
      />
      <div className="relative mx-auto w-full max-w-4xl px-5 py-20 sm:px-8 sm:py-28">
        <h2 className="text-center text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
          Frequently
          <br />
          Asked Questions
        </h2>

        <div className="mt-14 divide-y">
          {questions.map((item) => (
            <details key={item.q} className="group py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 text-base font-bold sm:text-lg">
                {item.q}
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                  <Plus className="size-4 group-open:hidden" />
                  <Minus className="hidden size-4 group-open:block" />
                </span>
              </summary>
              <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-foreground/75">
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-16 text-center">
          <p className="text-2xl font-bold tracking-tight sm:text-3xl">
            Need more information{" "}
            <span role="img" aria-label="fire">
              🔥
            </span>
          </p>
          <Link
            href="/seeker/coach"
            className="mt-6 inline-flex min-h-13 items-center highlight-pill px-7 text-xl font-bold tracking-tight sm:text-2xl"
          >
            Ask the AI coach
          </Link>
        </div>
      </div>
    </section>
  );
}
