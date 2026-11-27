import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Choice<T extends string> = { value: T; label: ReactNode };

// One choice from a short list, drawn as a single track that fills its row:
// each option takes the room its words need plus an even share of the rest.
// On a narrow card the options fall into two columns instead, the last one
// spanning both when the count is odd. The group is named by a heading
// elsewhere on the page.
export function SegmentedChoice<T extends string>({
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
    <div className="@container">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className="grid grid-cols-2 gap-1 rounded-2xl bg-secondary p-1 @md:flex"
      >
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cn(
              "flex h-10 flex-auto cursor-pointer items-center justify-center rounded-xl px-3 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors select-none hover:text-foreground",
              "has-checked:bg-card has-checked:text-foreground has-checked:shadow-soft has-checked:ring-1 has-checked:ring-border",
              "has-focus-visible:ring-2 has-focus-visible:ring-ring/40",
              "odd:last:col-span-2",
            )}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              defaultChecked={choice.value === defaultValue}
              className="sr-only"
            />
            {choice.label}
          </label>
        ))}
      </div>
    </div>
  );
}
