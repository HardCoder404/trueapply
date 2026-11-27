import { Check } from "lucide-react";

type Choice<T extends string> = { value: T; label: string };

// One choice from a short list, as a row of chips that are only as wide as
// their words. The group takes its name from a heading elsewhere on the page.
export function ChoiceChips<T extends string>({
  name,
  labelledBy,
  describedBy,
  choices,
  defaultValue,
}: {
  name: string;
  labelledBy: string;
  describedBy?: string;
  choices: ReadonlyArray<Choice<T>>;
  defaultValue?: T | null;
}) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="flex flex-wrap gap-2"
    >
      {choices.map((choice) => (
        <label
          key={choice.value}
          className="tap-target inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground/75 transition-colors select-none hover:border-ring/60 hover:text-foreground has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/30"
        >
          <input
            type="radio"
            name={name}
            value={choice.value}
            defaultChecked={choice.value === defaultValue}
            className="peer sr-only"
          />
          <Check className="-ml-1 hidden size-3.5 peer-checked:block" aria-hidden />
          {choice.label}
        </label>
      ))}
    </div>
  );
}
