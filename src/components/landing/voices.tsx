import { Briefcase, Code, User } from "lucide-react";

import { cn } from "@/lib/utils";

const voices = [
  {
    id: "seekers",
    icon: User,
    name: "For job seekers",
    role: "True jobs",
    quote:
      "Stop applying into black holes. Every role here shows a salary and a Reality Score before you spend a single minute on it.",
    tone: "from-[#6f8cff] to-[#3d5cff]",
  },
  {
    id: "skills",
    icon: Code,
    name: "For proven skills",
    role: "True skills",
    quote:
      "No resume keyword games. A short, graded challenge gives you a score you actually own, and recruiters see it first.",
    tone: "from-[#c47dff] to-[#8b4dff]",
  },
  {
    id: "recruiters",
    icon: Briefcase,
    name: "For recruiters",
    role: "True hiring",
    quote:
      "Applicants arrive ranked by verified skill, and the seven-day reply window keeps every pipeline honest on both sides.",
    tone: "from-[#ffb36b] to-[#ff7a3d]",
  },
];

// The three voices read as a thread: big statements, alternately indented,
// with the gradient icon standing in for a portrait.
export function Voices() {
  return (
    <section className="relative">
      <div className="relative mx-auto w-full max-w-[100rem] px-5 pt-20 pb-10 sm:px-8 sm:pt-28 sm:pb-14">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            True Jobs. True Skills.
            <br />
            True Hiring.
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
            Three promises, the same on every listing. Here is what each one means in
            practice.
          </p>
        </div>

        <ol className="mx-auto mt-10 max-w-5xl divide-y divide-border border-y border-border sm:mt-12">
          {voices.map((voice, index) => {
            const Icon = voice.icon;
            return (
              <li
                key={voice.id}
                className={cn("py-8 sm:py-10", index % 2 ? "sm:pl-[14%]" : "sm:pr-[14%]")}
              >
                <figure className="flex items-start gap-4 sm:gap-6">
                  <span
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)] sm:size-16",
                      voice.tone,
                    )}
                  >
                    <Icon className="size-5 sm:size-7" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0 pt-1 sm:pt-2">
                    <blockquote>
                      <p className="text-lg leading-snug font-semibold text-balance sm:text-2xl lg:text-[1.75rem] lg:leading-[1.3]">
                        <span aria-hidden className="text-gradient-brand">
                          &ldquo;
                        </span>
                        {voice.quote}
                        <span aria-hidden className="text-gradient-brand">
                          &rdquo;
                        </span>
                      </p>
                    </blockquote>
                    <figcaption className="mt-4 text-sm text-foreground/70 sm:text-[15px]">
                      <span className="font-bold text-foreground">{voice.name}</span>
                      <span aria-hidden> · </span>
                      {voice.role}
                    </figcaption>
                  </div>
                </figure>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
