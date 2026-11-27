import { ArrowUp, Sparkles } from "lucide-react";
import Link from "next/link";

// The coach, reachable from the dashboard: type a question or pick one, and
// the coach page opens with it ready to send.
export function CoachPrompt({ questions }: { questions: string[] }) {
  return (
    <section
      aria-labelledby="coach-heading"
      className="ink-panel flex flex-col justify-center rounded-3xl p-5 sm:p-6"
    >
      <p className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold">
        <Sparkles className="size-3.5" aria-hidden />
        Career coach
      </p>
      <h2 id="coach-heading" className="mt-4 text-xl font-bold tracking-tight">
        Ask what to do next
      </h2>
      <p className="mt-1 text-sm text-white/60">
        It reads the open roles and your verified scores before it answers.
      </p>

      <form
        action="/seeker/coach"
        className="mt-5 flex items-center gap-2 rounded-full bg-white/10 p-1.5 pl-4 focus-within:ring-2 focus-within:ring-white/40"
      >
        <label htmlFor="coach-question" className="sr-only">
          Your question for the coach
        </label>
        <input
          id="coach-question"
          name="q"
          required
          maxLength={300}
          autoComplete="off"
          placeholder="Ask about roles, skills or pay"
          className="h-9 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/50"
        />
        <button
          type="submit"
          aria-label="Open the coach with this question"
          className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform hover:scale-105"
        >
          <ArrowUp className="size-4" />
        </button>
      </form>

      <ul className="mt-4 flex flex-wrap gap-2">
        {questions.map((question) => (
          <li key={question}>
            <Link
              href={`/seeker/coach?q=${encodeURIComponent(question)}`}
              className="tap-target inline-flex min-h-9 items-center rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
            >
              {question}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
