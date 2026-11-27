import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Label } from "@/components/ui/label";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  // Kept off the public portfolio; shown only to companies the person applies to.
  locked?: boolean;
  className?: string;
  children: ReactNode;
};

export function Field({
  id,
  label,
  hint,
  error,
  optional,
  locked,
  className,
  children,
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id}>{label}</Label>
        {(optional || locked) && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
            {locked && <Lock className="size-3" aria-hidden />}
            {[locked && "Private", optional && "Optional"].filter(Boolean).join(" · ")}
          </span>
        )}
      </div>
      {children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-muted-foreground">
          {error}
        </p>
      )}
    </div>
  );
}
