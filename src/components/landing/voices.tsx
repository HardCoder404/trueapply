import { Briefcase, Code, User } from "lucide-react";

import { WaveLines } from "@/components/decor/wave-lines";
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

// CSS-only switcher: the hidden radios drive which quote is visible and which
// avatar wears the gradient ring, so the section ships no client JavaScript.
export function Voices() {
  return (
    <section className="relative overflow-hidden">
      <WaveLines
        variant="ribbon"
        id="voices"
        className="absolute -top-16 -right-40 w-[30rem] opacity-70 sm:w-[44rem]"
      />
      <div className="relative mx-auto w-full max-w-7xl px-5 py-20 text-center sm:px-8 sm:py-28">
        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
          What Our Users Say
        </h2>

        <div className="mx-auto mt-10 max-w-3xl">
          {voices.map((voice, index) => (
            <input
              key={voice.id}
              type="radio"
              name="voice"
              id={`voice-${voice.id}`}
              defaultChecked={index === 0}
              className={cn("peer sr-only", `peer/${voice.id}`)}
              aria-label={voice.name}
            />
          ))}

          {voices.map((voice) => (
            <figure
              key={voice.id}
              className={cn(
                "hidden",
                voice.id === "seekers" && "peer-checked/seekers:block",
                voice.id === "skills" && "peer-checked/skills:block",
                voice.id === "recruiters" && "peer-checked/recruiters:block",
              )}
            >
              <blockquote className="relative px-6 sm:px-12">
                <span
                  aria-hidden
                  className="absolute top-0 left-0 text-gradient-brand text-6xl leading-none font-black"
                >
                  &ldquo;
                </span>
                <p className="pt-6 text-lg leading-relaxed text-foreground/85 sm:text-xl">
                  {voice.quote}
                </p>
                <span
                  aria-hidden
                  className="absolute right-0 -bottom-8 text-gradient-brand text-6xl leading-none font-black"
                >
                  &rdquo;
                </span>
              </blockquote>
              <figcaption className="mt-14">
                <p className="text-xl font-bold">{voice.name}</p>
                <p className="mt-1 text-[15px] text-foreground/70">{voice.role}</p>
              </figcaption>
            </figure>
          ))}

          <div className="mt-10 flex items-center justify-center gap-4 sm:gap-6">
            {voices.map((voice) => {
              const Icon = voice.icon;
              return (
                <label
                  key={voice.id}
                  htmlFor={`voice-${voice.id}`}
                  className={cn(
                    "grid size-16 cursor-pointer place-items-center rounded-full bg-gradient-to-br text-white ring-4 ring-transparent transition-[transform,box-shadow] hover:scale-105 sm:size-20",
                    voice.tone,
                    voice.id === "seekers" &&
                      "peer-checked/seekers:scale-110 peer-checked/seekers:ring-[#c4b5fd]",
                    voice.id === "skills" &&
                      "peer-checked/skills:scale-110 peer-checked/skills:ring-[#c4b5fd]",
                    voice.id === "recruiters" &&
                      "peer-checked/recruiters:scale-110 peer-checked/recruiters:ring-[#c4b5fd]",
                  )}
                >
                  <Icon className="size-7" strokeWidth={1.75} />
                  <span className="sr-only">{voice.name}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
