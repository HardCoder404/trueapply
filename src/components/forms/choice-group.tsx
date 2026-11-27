import { cn } from "@/lib/utils";

type Choice<T extends string> = { value: T; label: string; hint?: string };

type ChoiceGroupProps<T extends string> = {
  name: string;
  label: string;
  choices: ReadonlyArray<Choice<T>>;
  defaultValue?: T;
  error?: string;
  columns?: 2 | 3 | 4 | 5;
};

const columnClasses = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
};

export function ChoiceGroup<T extends string>({
  name,
  label,
  choices,
  defaultValue,
  error,
  columns = 2,
}: ChoiceGroupProps<T>) {
  const errorId = `${name}-error`;

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm font-medium">{label}</legend>
      <div className={cn("mt-2 grid gap-2", columnClasses[columns])}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-11 cursor-pointer flex-col justify-center rounded-2xl border border-border bg-card px-3.5 py-2.5 text-sm transition-colors hover:border-ring/60 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/30"
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              defaultChecked={choice.value === defaultValue}
              className="sr-only"
            />
            <span className="font-medium">{choice.label}</span>
            {choice.hint && <span className="text-xs opacity-70">{choice.hint}</span>}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-muted-foreground">
          {error}
        </p>
      )}
    </fieldset>
  );
}
