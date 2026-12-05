import type { ChallengeBrief } from "@/db/schema";

// Text from the writer marks code with backticks: show those as code.
function Rich({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/g).map((part, index) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code
        key={index}
        className="rounded bg-secondary px-1 py-0.5 font-mono text-[0.85em] text-foreground"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5 text-sm leading-relaxed text-foreground/80">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span
            aria-hidden
            className="mt-2 size-1 shrink-0 rounded-full bg-foreground/50"
          />
          <span>
            <Rich text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

const code =
  "mt-1 overflow-x-auto rounded-lg bg-card px-3 py-2 font-mono text-[13px] leading-relaxed whitespace-pre-wrap ring-1 ring-border";

// The task laid out like a problem on a coding platform: the situation, the
// change asked for, what must hold afterwards, worked examples, the limits
// and what to hand in. Older tasks without the full layout show their text.
export function ChallengeBriefView({
  brief,
  description,
  rubric,
}: {
  brief: ChallengeBrief | null;
  description: string;
  rubric: string[];
}) {
  return (
    <div className="space-y-6">
      {brief ? (
        <>
          <p className="text-[15px] leading-relaxed text-foreground/85">
            {brief.context}
          </p>
          <Section title="Your task">
            <p className="text-[15px] leading-relaxed text-foreground/85">
              <Rich text={brief.task} />
            </p>
          </Section>
          <Section title="Requirements">
            <Bullets items={brief.requirements} />
          </Section>
          {brief.examples.length > 0 && (
            <Section title="Examples">
              <div className="space-y-3">
                {brief.examples.map((example, index) => (
                  <div key={index} className="rounded-xl bg-secondary/60 p-4">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Example {index + 1}
                    </p>
                    <p className="mt-2 text-xs font-medium">Input</p>
                    <pre className={code}>{example.input}</pre>
                    <p className="mt-2 text-xs font-medium">Expected</p>
                    <pre className={code}>{example.output}</pre>
                    {example.explanation && (
                      <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                        <Rich text={example.explanation} />
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}
          {brief.constraints.length > 0 && (
            <Section title="Constraints">
              <Bullets items={brief.constraints} />
            </Section>
          )}
          <Section title="Hand in">
            <p className="text-sm leading-relaxed text-foreground/80">
              <Rich text={brief.deliverable} />
            </p>
          </Section>
        </>
      ) : (
        <p className="text-[15px] leading-relaxed whitespace-pre-line text-foreground/85">
          <Rich text={description} />
        </p>
      )}

      {rubric.length > 0 && (
        <Section title="Graded on">
          <Bullets items={rubric} />
        </Section>
      )}
    </div>
  );
}
