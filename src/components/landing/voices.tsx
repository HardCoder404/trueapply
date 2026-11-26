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

// All three voices side by side: a quote, then who is speaking.
export function Voices() {
  return (
    <section className="relative">
      <div className="relative mx-auto w-full max-w-[100rem] px-5 py-20 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            What Our Users Say
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-foreground/75">
            Three sides of hiring, one set of rules. Here is what each one gets out of
            TrueApply.
          </p>
        </div>

        <ul className="mx-auto mt-14 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {voices.map((voice, index) => {
            const Icon = voice.icon;
            return (
              <li
                key={voice.id}
                className={cn(index === 2 && "sm:col-span-2 lg:col-span-1")}
              >
                <figure className="gradient-ring relative flex h-full flex-col rounded-3xl bg-card p-7 shadow-soft transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-8">
                  <span
                    aria-hidden
                    className="text-gradient-brand text-6xl leading-none font-black"
                  >
                    &ldquo;
                  </span>
                  <blockquote className="mt-3 text-[17px] leading-relaxed text-foreground/85">
                    {voice.quote}
                  </blockquote>
                  <figcaption className="mt-auto flex items-center gap-4 pt-8">
                    <span
                      className={cn(
                        "grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]",
                        voice.tone,
                      )}
                    >
                      <Icon className="size-6" strokeWidth={1.75} />
                    </span>
                    <span>
                      <span className="block text-lg font-bold">{voice.name}</span>
                      <span className="mt-0.5 block text-sm text-foreground/70">
                        {voice.role}
                      </span>
                    </span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
