import { Badge } from "@/components/ui/badge";
import type { Defense } from "@/db/schema";

// The explain-your-code round as both sides see it: the questions, the timed
// answers and how well each one matched the code.
export function DefenseSummary({
  defense,
  forRecruiter = false,
}: {
  defense: Defense;
  forRecruiter?: boolean;
}) {
  const answered = defense.questions.filter((item) => item.answer).length;
  const roundSignals = defense.integrity;
  const roundFlagged =
    roundSignals && (roundSignals.tabSwitches > 0 || roundSignals.pasteAttempts > 0);

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge asChild className="h-7 px-3 font-semibold">
          <h3>Explain-your-code round</h3>
        </Badge>
        <span className="text-sm text-muted-foreground tabular-nums">
          <span className="font-bold text-foreground">{defense.score ?? 0}</span> / 100 ·{" "}
          {answered} of {defense.questions.length} answered
        </span>
      </div>

      {defense.summary && (
        <p className="mt-3 text-[15px] leading-relaxed">{defense.summary}</p>
      )}

      <ol className="mt-4 space-y-4">
        {defense.questions.map((item, index) => (
          <li key={item.question} className="flex gap-3">
            <span className="mt-0.5 text-sm font-bold text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.question}</p>
              <p
                className={`mt-1.5 text-sm leading-relaxed whitespace-pre-line ${item.answer ? "" : "text-muted-foreground italic"}`}
              >
                {item.answer ?? "No answer."}
              </p>
              {item.note && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">
                    {item.score ?? 0}
                  </span>{" "}
                  · {item.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {forRecruiter && roundFlagged && (
        <p className="mt-4 text-xs text-muted-foreground">
          During the round: left the tab {roundSignals.tabSwitches}×,{" "}
          {roundSignals.pasteAttempts} paste attempt
          {roundSignals.pasteAttempts === 1 ? "" : "s"}. Each costs ten points of the
          round score.
        </p>
      )}
    </section>
  );
}
